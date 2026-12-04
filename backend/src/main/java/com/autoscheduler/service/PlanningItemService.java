package com.autoscheduler.service;

import com.autoscheduler.dto.*;
import com.autoscheduler.exception.BadRequestException;
import com.autoscheduler.exception.ForbiddenException;
import com.autoscheduler.exception.ResourceNotFoundException;
import com.autoscheduler.model.*;
import com.autoscheduler.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class PlanningItemService {

    private final TaskCategoryRepository categoryRepository;
    private final SchedulingProfileRepository profileRepository;
    private final TaskRepository taskRepository;
    private final FixedCommitmentRepository commitmentRepository;
    private final ScheduledBlockRepository scheduledBlockRepository;

    public PlanningItemService(
            TaskCategoryRepository categoryRepository,
            SchedulingProfileRepository profileRepository,
            TaskRepository taskRepository,
            FixedCommitmentRepository commitmentRepository,
            ScheduledBlockRepository scheduledBlockRepository
    ) {
        this.categoryRepository = categoryRepository;
        this.profileRepository = profileRepository;
        this.taskRepository = taskRepository;
        this.commitmentRepository = commitmentRepository;
        this.scheduledBlockRepository = scheduledBlockRepository;
    }

    @Transactional(readOnly = true)
    public List<TaskCategoryDto> getAllCategories() {
        return categoryRepository.findAll().stream()
                .map(c -> new TaskCategoryDto(c.getId(), c.getName(), c.getColorHex(), c.getDefaultStressPerHour()))
                .toList();
    }

    @Transactional(readOnly = true)
    public SchedulingProfileDto getProfile(AppUser user) {
        SchedulingProfile profile = findProfileOrThrow(user.getId());
        return toProfileDto(profile);
    }

    @Transactional
    public SchedulingProfileDto updateProfile(AppUser user, UpdateProfileRequest request) {
        if (request.dayEndHour() <= request.dayStartHour()) {
            throw new BadRequestException("Day end hour must be strictly after day start hour");
        }

        SchedulingProfile profile = findProfileOrThrow(user.getId());
        profile.setDailyStressBudget(request.dailyStressBudget());
        profile.setDayStartHour(request.dayStartHour());
        profile.setDayEndHour(request.dayEndHour());
        profile.setBreakMinutesBetweenBlocks(request.breakMinutesBetweenBlocks());

        return toProfileDto(profileRepository.save(profile));
    }

    @Transactional(readOnly = true)
    public List<TaskDto> getTasks(AppUser user, TaskStatus status, Long categoryId, Boolean mandatory) {
        return taskRepository.findByOwnerUserId(user.getId()).stream()
                .filter(task -> status == null || task.getStatus() == status)
                .filter(task -> categoryId == null || task.getCategory().getId().equals(categoryId))
                .filter(task -> mandatory == null || task.isMandatory() == mandatory)
                .map(this::toTaskDto)
                .toList();
    }

    @Transactional
    public TaskDto createTask(AppUser ownerUser, AppUser createdBy, TaskRequest request, boolean mandatory) {
        TaskCategory category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Task category not found with id: " + request.categoryId()));

        String normalizedAllowedDays = normalizeDaysCsv(request.allowedDays());

        Task task = new Task(
                ownerUser,
                createdBy,
                category,
                request.title().trim(),
                trimOrEmpty(request.description()),
                request.estimatedMinutes(),
                request.stressPerHour(),
                request.importance(),
                request.deadline(),
                request.preferredTimeSlot(),
                normalizedAllowedDays,
                TaskStatus.PENDING,
                mandatory
        );

        return toTaskDto(taskRepository.save(task));
    }

    @Transactional
    public TaskDto updateTask(AppUser currentUser, Long taskId, TaskRequest request) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found with id: " + taskId));

        if (!task.getOwnerUser().getId().equals(currentUser.getId())) {
            throw new ForbiddenException("You do not have permission to modify this task");
        }

        String normalizedAllowedDays = normalizeDaysCsv(request.allowedDays());

        // Enforce server-side protection on coordinator-assigned mandatory tasks
        if (task.isMandatory() && currentUser.getRole() == UserRole.USER) {
            boolean constraintsChanged = !task.getCategory().getId().equals(request.categoryId())
                    || !task.getTitle().equals(request.title().trim())
                    || !Objects.equals(trimOrEmpty(task.getDescription()), trimOrEmpty(request.description()))
                    || task.getEstimatedMinutes() != request.estimatedMinutes()
                    || task.getStressPerHour() != request.stressPerHour()
                    || task.getImportance() != request.importance()
                    || !Objects.equals(task.getDeadline(), request.deadline())
                    || task.getPreferredTimeSlot() != request.preferredTimeSlot()
                    || !task.getAllowedDays().equals(normalizedAllowedDays);

            if (constraintsChanged) {
                throw new ForbiddenException("Cannot modify constraints of a mandatory task assigned by your coordinator");
            }

            if (request.status() != null) {
                task.setStatus(request.status());
            }
            return toTaskDto(taskRepository.save(task));
        }

        TaskCategory category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Task category not found with id: " + request.categoryId()));

        task.setCategory(category);
        task.setTitle(request.title().trim());
        task.setDescription(trimOrEmpty(request.description()));
        task.setEstimatedMinutes(request.estimatedMinutes());
        task.setStressPerHour(request.stressPerHour());
        task.setImportance(request.importance());
        task.setDeadline(request.deadline());
        task.setPreferredTimeSlot(request.preferredTimeSlot());
        task.setAllowedDays(normalizedAllowedDays);

        if (request.status() != null) {
            task.setStatus(request.status());
        }

        return toTaskDto(taskRepository.save(task));
    }

    @Transactional
    public void deleteTask(AppUser currentUser, Long taskId) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found with id: " + taskId));

        if (!task.getOwnerUser().getId().equals(currentUser.getId())) {
            throw new ForbiddenException("You do not have permission to delete this task");
        }

        if (task.isMandatory() && currentUser.getRole() == UserRole.USER) {
            throw new ForbiddenException("Cannot delete a mandatory task assigned by your coordinator");
        }

        scheduledBlockRepository.deleteByTaskId(taskId);
        taskRepository.delete(task);
    }

    @Transactional(readOnly = true)
    public List<FixedCommitmentDto> getCommitments(AppUser user, LocalDate weekStart) {
        List<FixedCommitment> commitments;
        if (weekStart != null) {
            LocalDate weekEnd = weekStart.plusDays(6);
            commitments = commitmentRepository
                    .findByOwnerUserIdAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
                            user.getId(), weekEnd, weekStart
                    );
        } else {
            commitments = commitmentRepository.findByOwnerUserId(user.getId());
        }

        return commitments.stream()
                .map(this::toCommitmentDto)
                .toList();
    }

    @Transactional
    public FixedCommitmentDto createCommitment(
            AppUser ownerUser,
            AppUser createdBy,
            FixedCommitmentRequest request,
            boolean mandatory
    ) {
        if (request.endDate().isBefore(request.startDate())) {
            throw new BadRequestException("End date cannot be before start date");
        }
        if (!request.endTime().isAfter(request.startTime())) {
            throw new BadRequestException("End time must be strictly after start time");
        }

        String normalizedDays = normalizeDaysCsv(request.daysOfWeek());

        FixedCommitment commitment = new FixedCommitment(
                ownerUser,
                createdBy,
                request.title().trim(),
                trimOrEmpty(request.description()),
                request.startDate(),
                request.endDate(),
                normalizedDays,
                request.startTime(),
                request.endTime(),
                request.stressPerHour(),
                mandatory
        );

        return toCommitmentDto(commitmentRepository.save(commitment));
    }

    @Transactional
    public void deleteCommitment(AppUser currentUser, Long commitmentId) {
        FixedCommitment commitment = commitmentRepository.findById(commitmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Fixed commitment not found with id: " + commitmentId));

        if (!commitment.getOwnerUser().getId().equals(currentUser.getId())) {
            throw new ForbiddenException("You do not have permission to delete this commitment");
        }

        if (commitment.isMandatory() && currentUser.getRole() == UserRole.USER) {
            throw new ForbiddenException("Cannot delete a mandatory commitment assigned by your coordinator");
        }

        commitmentRepository.delete(commitment);
    }

    // --- Shared mapping and utility helpers ---

    public SchedulingProfile findProfileOrThrow(Long userId) {
        return profileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Scheduling profile not found for user id: " + userId));
    }

    public SchedulingProfileDto toProfileDto(SchedulingProfile profile) {
        return new SchedulingProfileDto(
                profile.getId(),
                profile.getUser().getId(),
                profile.getDailyStressBudget(),
                profile.getDayStartHour(),
                profile.getDayEndHour(),
                profile.getBreakMinutesBetweenBlocks()
        );
    }

    public TaskDto toTaskDto(Task task) {
        int totalStress = computeStress(task.getStressPerHour(), task.getEstimatedMinutes());
        return new TaskDto(
                task.getId(),
                task.getOwnerUser().getId(),
                task.getCreatedBy().getId(),
                task.getCreatedBy().getFullName(),
                task.getCategory().getId(),
                task.getCategory().getName(),
                task.getCategory().getColorHex(),
                task.getTitle(),
                task.getDescription(),
                task.getEstimatedMinutes(),
                task.getStressPerHour(),
                totalStress,
                task.getImportance(),
                task.getDeadline(),
                task.getPreferredTimeSlot(),
                parseDaysCsv(task.getAllowedDays()),
                task.getStatus(),
                task.isMandatory()
        );
    }

    public FixedCommitmentDto toCommitmentDto(FixedCommitment commitment) {
        long minutes = Duration.between(commitment.getStartTime(), commitment.getEndTime()).toMinutes();
        int sessionStress = computeStress(commitment.getStressPerHour(), (int) minutes);
        return new FixedCommitmentDto(
                commitment.getId(),
                commitment.getOwnerUser().getId(),
                commitment.getCreatedBy().getId(),
                commitment.getCreatedBy().getFullName(),
                commitment.getTitle(),
                commitment.getDescription(),
                commitment.getStartDate(),
                commitment.getEndDate(),
                parseDaysCsv(commitment.getDaysOfWeek()),
                commitment.getStartTime(),
                commitment.getEndTime(),
                commitment.getStressPerHour(),
                sessionStress,
                commitment.isMandatory()
        );
    }

    public static int computeStress(int stressPerHour, int durationMinutes) {
        return (int) Math.round(stressPerHour * (durationMinutes / 60.0));
    }

    public static String normalizeDaysCsv(List<String> rawDays) {
        if (rawDays == null || rawDays.isEmpty()) {
            throw new BadRequestException("At least one day of the week must be selected");
        }

        Set<DayOfWeek> parsed = new LinkedHashSet<>();
        for (String raw : rawDays) {
            if (raw == null || raw.isBlank()) {
                continue;
            }
            try {
                parsed.add(DayOfWeek.valueOf(raw.trim().toUpperCase()));
            } catch (IllegalArgumentException ex) {
                throw new BadRequestException("Invalid day of week: " + raw);
            }
        }

        if (parsed.isEmpty()) {
            throw new BadRequestException("At least one valid day of the week must be selected");
        }

        return parsed.stream()
                .map(DayOfWeek::name)
                .collect(Collectors.joining(","));
    }

    public static List<String> parseDaysCsv(String csv) {
        if (csv == null || csv.isBlank()) {
            return List.of();
        }
        return Arrays.stream(csv.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    public static Set<DayOfWeek> parseDaysSet(String csv) {
        return parseDaysCsv(csv).stream()
                .map(DayOfWeek::valueOf)
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private String trimOrEmpty(String value) {
        return value == null ? "" : value.trim();
    }
}