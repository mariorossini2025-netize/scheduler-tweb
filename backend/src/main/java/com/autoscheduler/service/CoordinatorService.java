package com.autoscheduler.service;

import com.autoscheduler.dto.*;
import com.autoscheduler.exception.BadRequestException;
import com.autoscheduler.exception.ForbiddenException;
import com.autoscheduler.exception.ResourceNotFoundException;
import com.autoscheduler.model.*;
import com.autoscheduler.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class CoordinatorService {

    private final AppUserRepository appUserRepository;
    private final TaskRepository taskRepository;
    private final FixedCommitmentRepository commitmentRepository;
    private final ScheduledBlockRepository scheduledBlockRepository;
    private final PlanningItemService planningItemService;
    private final HeuristicSchedulerService schedulerService;

    public CoordinatorService(
            AppUserRepository appUserRepository,
            TaskRepository taskRepository,
            FixedCommitmentRepository commitmentRepository,
            ScheduledBlockRepository scheduledBlockRepository,
            PlanningItemService planningItemService,
            HeuristicSchedulerService schedulerService
    ) {
        this.appUserRepository = appUserRepository;
        this.taskRepository = taskRepository;
        this.commitmentRepository = commitmentRepository;
        this.scheduledBlockRepository = scheduledBlockRepository;
        this.planningItemService = planningItemService;
        this.schedulerService = schedulerService;
    }

    @Transactional(readOnly = true)
    public List<SupervisedUserOverviewDto> getSupervisedUsersOverview(AppUser coordinator, LocalDate rawWeekStart) {
        LocalDate weekStart = schedulerService.resolveWeekStart(rawWeekStart);
        List<AppUser> students = appUserRepository.findByCoordinatorId(coordinator.getId());

        return students.stream()
                .map(student -> buildOverview(student, weekStart))
                .toList();
    }

    @Transactional(readOnly = true)
    public WeeklyScheduleResponse getSupervisedUserSchedule(
            AppUser coordinator,
            Long studentId,
            LocalDate rawWeekStart
    ) {
        AppUser student = requireSupervisedStudent(coordinator, studentId);
        return schedulerService.getWeeklySchedule(student, rawWeekStart);
    }

    @Transactional
    public WeeklyScheduleResponse generateSupervisedUserSchedule(
            AppUser coordinator,
            Long studentId,
            LocalDate rawWeekStart
    ) {
        AppUser student = requireSupervisedStudent(coordinator, studentId);
        return schedulerService.generateWeeklySchedule(student, rawWeekStart);
    }

    @Transactional
    public TaskDto assignMandatoryTask(AppUser coordinator, Long studentId, TaskRequest request) {
        AppUser student = requireSupervisedStudent(coordinator, studentId);
        return planningItemService.createTask(student, coordinator, request, true);
    }

    @Transactional
    public FixedCommitmentDto assignMandatoryCommitment(
            AppUser coordinator,
            Long studentId,
            FixedCommitmentRequest request
    ) {
        AppUser student = requireSupervisedStudent(coordinator, studentId);
        return planningItemService.createCommitment(student, coordinator, request, true);
    }

    @Transactional
    public void deleteMandatoryItem(AppUser coordinator, String type, Long itemId) {
        if (type == null || type.isBlank()) {
            throw new BadRequestException("Item type must be 'task' or 'commitment'");
        }

        switch (type.trim().toLowerCase()) {
            case "task" -> {
                Task task = taskRepository.findById(itemId)
                        .orElseThrow(() -> new ResourceNotFoundException("Task not found with id: " + itemId));
                verifyMandatoryOwnership(coordinator, task.isMandatory(), task.getCreatedBy(), task.getOwnerUser());
                scheduledBlockRepository.deleteByTaskId(itemId);
                taskRepository.delete(task);
            }
            case "commitment" -> {
                FixedCommitment commitment = commitmentRepository.findById(itemId)
                        .orElseThrow(() -> new ResourceNotFoundException("Fixed commitment not found with id: " + itemId));
                verifyMandatoryOwnership(coordinator, commitment.isMandatory(), commitment.getCreatedBy(), commitment.getOwnerUser());
                commitmentRepository.delete(commitment);
            }
            default -> throw new BadRequestException("Unsupported item type: " + type + ". Expected 'task' or 'commitment'");
        }
    }

    // --- Internal authorization and aggregation helpers ---

    private AppUser requireSupervisedStudent(AppUser coordinator, Long studentId) {
        AppUser student = appUserRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + studentId));

        if (student.getRole() != UserRole.USER
                || student.getCoordinator() == null
                || !student.getCoordinator().getId().equals(coordinator.getId())) {
            throw new ForbiddenException("You are not authorized to supervise user id: " + studentId);
        }
        return student;
    }

    private void verifyMandatoryOwnership(
            AppUser coordinator,
            boolean mandatory,
            AppUser createdBy,
            AppUser ownerUser
    ) {
        boolean isSupervisedOwner = ownerUser.getCoordinator() != null
                && ownerUser.getCoordinator().getId().equals(coordinator.getId());
        boolean isCreator = createdBy.getId().equals(coordinator.getId());

        if (!mandatory || !isSupervisedOwner || !isCreator) {
            throw new ForbiddenException("Coordinators can only remove mandatory items they assigned to their supervised students");
        }
    }

    private SupervisedUserOverviewDto buildOverview(AppUser student, LocalDate weekStart) {
        WeeklyScheduleResponse schedule = schedulerService.getWeeklySchedule(student, weekStart);
        List<Task> tasks = taskRepository.findByOwnerUserId(student.getId());
        List<FixedCommitment> commitments = commitmentRepository.findByOwnerUserId(student.getId());

        long pendingCount = tasks.stream().filter(t -> t.getStatus() == TaskStatus.PENDING).count();
        long scheduledCount = tasks.stream().filter(t -> t.getStatus() == TaskStatus.SCHEDULED).count();
        long completedCount = tasks.stream().filter(t -> t.getStatus() == TaskStatus.COMPLETED).count();

        long mandatoryCount = tasks.stream().filter(Task::isMandatory).count()
                + commitments.stream().filter(FixedCommitment::isMandatory).count();

        int weeklyTotalStress = schedule.dailyStressSummaries().stream()
                .mapToInt(DailyStressSummaryDto::totalStress)
                .sum();
        int maxDailyStress = schedule.dailyStressSummaries().stream()
                .mapToInt(DailyStressSummaryDto::totalStress)
                .max()
                .orElse(0);
        boolean hasOverloadedDay = schedule.dailyStressSummaries().stream()
                .anyMatch(DailyStressSummaryDto::overloaded);

        return new SupervisedUserOverviewDto(
                student.getId(),
                student.getUsername(),
                student.getFullName(),
                schedule.profile().dailyStressBudget(),
                pendingCount,
                scheduledCount,
                completedCount,
                mandatoryCount,
                weeklyTotalStress,
                maxDailyStress,
                hasOverloadedDay
        );
    }
}