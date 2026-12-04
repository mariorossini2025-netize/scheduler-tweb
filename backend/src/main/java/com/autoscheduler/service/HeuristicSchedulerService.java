package com.autoscheduler.service;

import com.autoscheduler.dto.*;
import com.autoscheduler.exception.ForbiddenException;
import com.autoscheduler.exception.ResourceNotFoundException;
import com.autoscheduler.model.*;
import com.autoscheduler.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.TemporalAdjusters;
import java.util.*;

@Service
public class HeuristicSchedulerService {

    private final PlanningItemService planningItemService;
    private final FixedCommitmentRepository commitmentRepository;
    private final TaskRepository taskRepository;
    private final ScheduledBlockRepository scheduledBlockRepository;
    private final ScheduleRunLogRepository runLogRepository;

    public HeuristicSchedulerService(
            PlanningItemService planningItemService,
            FixedCommitmentRepository commitmentRepository,
            TaskRepository taskRepository,
            ScheduledBlockRepository scheduledBlockRepository,
            ScheduleRunLogRepository runLogRepository
    ) {
        this.planningItemService = planningItemService;
        this.commitmentRepository = commitmentRepository;
        this.taskRepository = taskRepository;
        this.scheduledBlockRepository = scheduledBlockRepository;
        this.runLogRepository = runLogRepository;
    }

    @Transactional(readOnly = true)
    public WeeklyScheduleResponse getWeeklySchedule(AppUser user, LocalDate rawWeekStart) {
        LocalDate weekStart = resolveWeekStart(rawWeekStart);
        LocalDate weekEnd = weekStart.plusDays(6);

        SchedulingProfile profile = planningItemService.findProfileOrThrow(user.getId());
        List<FixedCommitment> commitments = commitmentRepository
                .findByOwnerUserIdAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
                        user.getId(), weekEnd, weekStart
                );
        List<ScheduledBlock> blocks = scheduledBlockRepository
                .findByOwnerUserIdAndDateBetweenOrderByDateAscStartTimeAsc(user.getId(), weekStart, weekEnd);

        List<UnscheduledTaskDto> pendingTasks = taskRepository
                .findByOwnerUserIdAndStatus(user.getId(), TaskStatus.PENDING).stream()
                .map(task -> new UnscheduledTaskDto(
                        planningItemService.toTaskDto(task),
                        "Not yet scheduled for this week"
                ))
                .toList();

        ScheduleRunLogDto lastLog = runLogRepository
                .findTop10ByOwnerUserIdOrderByExecutedAtDesc(user.getId()).stream()
                .filter(log -> log.getWeekStartDate().equals(weekStart))
                .findFirst()
                .map(this::toRunLogDto)
                .orElse(null);

        return assembleWeeklyResponse(weekStart, weekEnd, profile, commitments, blocks, pendingTasks, lastLog);
    }

    @Transactional
    public WeeklyScheduleResponse generateWeeklySchedule(AppUser user, LocalDate rawWeekStart) {
        LocalDate weekStart = resolveWeekStart(rawWeekStart);
        LocalDate weekEnd = weekStart.plusDays(6);

        SchedulingProfile profile = planningItemService.findProfileOrThrow(user.getId());
        int dayStartMin = profile.getDayStartHour() * 60;
        int dayEndMin = profile.getDayEndHour() * 60;
        int breakMin = profile.getBreakMinutesBetweenBlocks();
        int dailyBudget = profile.getDailyStressBudget();

        // 1. Remove previous PLANNED blocks in this week and return their tasks to PENDING
        List<ScheduledBlock> existingPlanned = scheduledBlockRepository
                .findByOwnerUserIdAndDateBetweenAndStatus(user.getId(), weekStart, weekEnd, BlockStatus.PLANNED);

        Set<Long> resetTaskIds = new HashSet<>();
        for (ScheduledBlock block : existingPlanned) {
            Task task = block.getTask();
            if (task.getStatus() != TaskStatus.COMPLETED) {
                task.setStatus(TaskStatus.PENDING);
                resetTaskIds.add(task.getId());
            }
        }
        scheduledBlockRepository.deleteAll(existingPlanned);
        scheduledBlockRepository.flush();

        // 2. Load commitments and already COMPLETED blocks in this week
        List<FixedCommitment> commitments = commitmentRepository
                .findByOwnerUserIdAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
                        user.getId(), weekEnd, weekStart
                );
        List<ScheduledBlock> completedBlocks = scheduledBlockRepository
                .findByOwnerUserIdAndDateBetweenAndStatus(user.getId(), weekStart, weekEnd, BlockStatus.COMPLETED);

        // 3. Build free intervals and initial daily stress for each of the 7 days
        List<DaySlotState> weekDays = new ArrayList<>(7);
        for (int i = 0; i < 7; i++) {
            LocalDate currentDate = weekStart.plusDays(i);
            DaySlotState state = new DaySlotState(currentDate, dayStartMin, dayEndMin);

            for (FixedCommitment commitment : commitments) {
                if (isCommitmentActiveOn(commitment, currentDate)) {
                    int commStart = toMinutes(commitment.getStartTime());
                    int commEnd = toMinutes(commitment.getEndTime());
                    state.subtractInterval(commStart - breakMin, commEnd + breakMin);
                    state.fixedStress += PlanningItemService.computeStress(
                            commitment.getStressPerHour(),
                            commEnd - commStart
                    );
                }
            }

            for (ScheduledBlock completed : completedBlocks) {
                if (completed.getDate().equals(currentDate)) {
                    int blockStart = toMinutes(completed.getStartTime());
                    int blockEnd = toMinutes(completed.getEndTime());
                    state.subtractInterval(blockStart - breakMin, blockEnd + breakMin);
                    state.scheduledStress += completed.getStressLoad();
                }
            }

            weekDays.add(state);
        }

        // 4. Load PENDING candidate tasks and sort by heuristic priority
        List<Task> candidates = new ArrayList<>(
                taskRepository.findByOwnerUserIdAndStatus(user.getId(), TaskStatus.PENDING)
        );
        candidates.sort(buildTaskPriorityComparator(weekEnd));

        // 5. Greedy heuristic placement with preferred-slot and load-balancing scoring
        List<ScheduledBlock> newlyCreatedBlocks = new ArrayList<>();
        List<UnscheduledTaskDto> unscheduledTasks = new ArrayList<>();
        int totalStressAssigned = 0;

        for (Task task : candidates) {
            int duration = task.getEstimatedMinutes();
            int taskStress = PlanningItemService.computeStress(task.getStressPerHour(), duration);
            Set<DayOfWeek> allowedDays = PlanningItemService.parseDaysSet(task.getAllowedDays());

            PlacementCandidate bestCandidate = null;
            boolean hadAllowedDayBeforeDeadline = false;
            boolean hadDayWithinStressBudget = false;

            for (int dayIdx = 0; dayIdx < 7; dayIdx++) {
                DaySlotState dayState = weekDays.get(dayIdx);
                if (!allowedDays.contains(dayState.date.getDayOfWeek())) {
                    continue;
                }
                if (task.getDeadline() != null && dayState.date.isAfter(task.getDeadline())) {
                    continue;
                }
                hadAllowedDayBeforeDeadline = true;

                int projectedDailyStress = dayState.totalStress() + taskStress;
                if (projectedDailyStress > dailyBudget) {
                    continue;
                }
                hadDayWithinStressBudget = true;

                for (TimeInterval interval : dayState.freeIntervals) {
                    if (interval.length() < duration) {
                        continue;
                    }

                    for (int candidateStart : collectCandidateStarts(interval, duration, task.getPreferredTimeSlot())) {
                        double score = scoreCandidateSlot(
                                dayIdx,
                                candidateStart,
                                duration,
                                task,
                                projectedDailyStress,
                                dailyBudget,
                                weekEnd
                        );
                        if (bestCandidate == null || score > bestCandidate.score) {
                            bestCandidate = new PlacementCandidate(dayIdx, candidateStart, score);
                        }
                    }
                }
            }

            if (bestCandidate != null) {
                DaySlotState chosenDay = weekDays.get(bestCandidate.dayIndex);
                int chosenStart = bestCandidate.startMin;
                int chosenEnd = chosenStart + duration;

                ScheduledBlock block = new ScheduledBlock(
                        user,
                        task,
                        chosenDay.date,
                        fromMinutes(chosenStart),
                        fromMinutes(chosenEnd),
                        taskStress,
                        BlockStatus.PLANNED
                );
                newlyCreatedBlocks.add(block);

                chosenDay.subtractInterval(chosenStart - breakMin, chosenEnd + breakMin);
                chosenDay.scheduledStress += taskStress;
                totalStressAssigned += taskStress;
                task.setStatus(TaskStatus.SCHEDULED);
            } else {
                task.setStatus(TaskStatus.PENDING);
                String reason = determineUnscheduledReason(
                        hadAllowedDayBeforeDeadline,
                        hadDayWithinStressBudget,
                        task.getDeadline(),
                        weekStart
                );
                unscheduledTasks.add(new UnscheduledTaskDto(planningItemService.toTaskDto(task), reason));
            }
        }

        scheduledBlockRepository.saveAll(newlyCreatedBlocks);
        if (!candidates.isEmpty() || !resetTaskIds.isEmpty()) {
            taskRepository.saveAll(candidates);
        }

        // 6. Persist run log
        ScheduleRunLog savedLog = runLogRepository.save(new ScheduleRunLog(
                user,
                weekStart,
                LocalDateTime.now(),
                newlyCreatedBlocks.size(),
                unscheduledTasks.size(),
                totalStressAssigned
        ));

        List<ScheduledBlock> allWeekBlocks = scheduledBlockRepository
                .findByOwnerUserIdAndDateBetweenOrderByDateAscStartTimeAsc(user.getId(), weekStart, weekEnd);

        return assembleWeeklyResponse(
                weekStart,
                weekEnd,
                profile,
                commitments,
                allWeekBlocks,
                unscheduledTasks,
                toRunLogDto(savedLog)
        );
    }

    @Transactional
    public ScheduledBlockDto updateBlockStatus(AppUser currentUser, Long blockId, BlockStatus newStatus) {
        ScheduledBlock block = scheduledBlockRepository.findById(blockId)
                .orElseThrow(() -> new ResourceNotFoundException("Scheduled block not found with id: " + blockId));

        if (!block.getOwnerUser().getId().equals(currentUser.getId())) {
            throw new ForbiddenException("You do not have permission to update this scheduled block");
        }

        block.setStatus(newStatus);
        Task parentTask = block.getTask();
        if (newStatus == BlockStatus.COMPLETED) {
            parentTask.setStatus(TaskStatus.COMPLETED);
        } else if (newStatus == BlockStatus.SKIPPED) {
            parentTask.setStatus(TaskStatus.PENDING);
        } else {
            parentTask.setStatus(TaskStatus.SCHEDULED);
        }

        taskRepository.save(parentTask);
        return toScheduledBlockDto(scheduledBlockRepository.save(block));
    }

    @Transactional(readOnly = true)
    public List<ScheduleRunLogDto> getRecentLogs(AppUser user) {
        return runLogRepository.findTop10ByOwnerUserIdOrderByExecutedAtDesc(user.getId()).stream()
                .map(this::toRunLogDto)
                .toList();
    }

    public LocalDate resolveWeekStart(LocalDate rawWeekStart) {
        if (rawWeekStart == null) {
            return LocalDate.now().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        }
        return rawWeekStart;
    }

    // --- Assembly and heuristic helpers ---

    private WeeklyScheduleResponse assembleWeeklyResponse(
            LocalDate weekStart,
            LocalDate weekEnd,
            SchedulingProfile profile,
            List<FixedCommitment> commitments,
            List<ScheduledBlock> blocks,
            List<UnscheduledTaskDto> unscheduledTasks,
            ScheduleRunLogDto lastRunLog
    ) {
        List<FixedCommitmentInstanceDto> commitmentInstances = new ArrayList<>();
        Map<LocalDate, Integer> fixedStressByDate = new HashMap<>();
        Map<LocalDate, Integer> scheduledStressByDate = new HashMap<>();

        for (int i = 0; i < 7; i++) {
            LocalDate currentDate = weekStart.plusDays(i);
            fixedStressByDate.put(currentDate, 0);
            scheduledStressByDate.put(currentDate, 0);

            for (FixedCommitment commitment : commitments) {
                if (isCommitmentActiveOn(commitment, currentDate)) {
                    int durationMin = (int) Duration.between(commitment.getStartTime(), commitment.getEndTime()).toMinutes();
                    int stress = PlanningItemService.computeStress(commitment.getStressPerHour(), durationMin);
                    fixedStressByDate.merge(currentDate, stress, Integer::sum);
                    commitmentInstances.add(new FixedCommitmentInstanceDto(
                            commitment.getId(),
                            commitment.getTitle(),
                            commitment.getDescription(),
                            currentDate,
                            commitment.getStartTime(),
                            commitment.getEndTime(),
                            stress,
                            commitment.isMandatory(),
                            commitment.getCreatedBy().getFullName()
                    ));
                }
            }
        }

        commitmentInstances.sort(Comparator
                .comparing(FixedCommitmentInstanceDto::date)
                .thenComparing(FixedCommitmentInstanceDto::startTime));

        List<ScheduledBlockDto> blockDtos = new ArrayList<>(blocks.size());
        for (ScheduledBlock block : blocks) {
            if (block.getStatus() != BlockStatus.SKIPPED) {
                scheduledStressByDate.merge(block.getDate(), block.getStressLoad(), Integer::sum);
            }
            blockDtos.add(toScheduledBlockDto(block));
        }

        List<DailyStressSummaryDto> dailySummaries = new ArrayList<>(7);
        int budget = profile.getDailyStressBudget();
        for (int i = 0; i < 7; i++) {
            LocalDate currentDate = weekStart.plusDays(i);
            int fixedStress = fixedStressByDate.getOrDefault(currentDate, 0);
            int scheduledStress = scheduledStressByDate.getOrDefault(currentDate, 0);
            int total = fixedStress + scheduledStress;
            dailySummaries.add(new DailyStressSummaryDto(
                    currentDate,
                    currentDate.getDayOfWeek().name(),
                    fixedStress,
                    scheduledStress,
                    total,
                    budget,
                    total > budget
            ));
        }

        return new WeeklyScheduleResponse(
                weekStart,
                weekEnd,
                planningItemService.toProfileDto(profile),
                commitmentInstances,
                blockDtos,
                dailySummaries,
                unscheduledTasks,
                lastRunLog
        );
    }

    private Comparator<Task> buildTaskPriorityComparator(LocalDate weekEnd) {
        return Comparator
                .comparing(Task::isMandatory, Comparator.reverseOrder())
                .thenComparing(task -> task.getDeadline() != null && !task.getDeadline().isAfter(weekEnd), Comparator.reverseOrder())
                .thenComparing(Task::getDeadline, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(Task::getImportance, Comparator.reverseOrder())
                .thenComparing(Task::getEstimatedMinutes, Comparator.reverseOrder())
                .thenComparing(Task::getId);
    }

    private List<Integer> collectCandidateStarts(TimeInterval interval, int duration, PreferredTimeSlot preferred) {
        List<Integer> starts = new ArrayList<>(2);
        starts.add(interval.startMin);

        int preferredWindowStart = switch (preferred) {
            case MORNING -> 8 * 60;
            case AFTERNOON -> 12 * 60;
            case EVENING -> 18 * 60;
            case ANY -> -1;
        };

        if (preferredWindowStart > interval.startMin && preferredWindowStart + duration <= interval.endMin) {
            starts.add(preferredWindowStart);
        }
        return starts;
    }

    private double scoreCandidateSlot(
            int dayIndex,
            int startMin,
            int duration,
            Task task,
            int projectedDailyStress,
            int dailyBudget,
            LocalDate weekEnd
    ) {
        double score = 0.0;
        int midpoint = startMin + (duration / 2);

        // Preferred time slot bonus
        boolean matchesPreferred = switch (task.getPreferredTimeSlot()) {
            case MORNING -> midpoint >= 6 * 60 && midpoint < 12 * 60;
            case AFTERNOON -> midpoint >= 12 * 60 && midpoint < 18 * 60;
            case EVENING -> midpoint >= 18 * 60 && midpoint <= 23 * 60;
            case ANY -> true;
        };
        if (task.getPreferredTimeSlot() == PreferredTimeSlot.ANY) {
            score += 20.0;
        } else if (matchesPreferred) {
            score += 50.0;
        }

        // Load balancing bonus: prefer days with more remaining stress budget
        double remainingRatio = (dailyBudget - projectedDailyStress) / (double) Math.max(1, dailyBudget);
        score += remainingRatio * 40.0;

        // Slight urgency bias toward earlier days when deadline falls within the current week
        if (task.getDeadline() != null && !task.getDeadline().isAfter(weekEnd)) {
            score -= dayIndex * 2.5;
        } else {
            score -= dayIndex * 0.5;
        }

        return score;
    }

    private String determineUnscheduledReason(
            boolean hadAllowedDayBeforeDeadline,
            boolean hadDayWithinStressBudget,
            LocalDate deadline,
            LocalDate weekStart
    ) {
        if (!hadAllowedDayBeforeDeadline) {
            if (deadline != null && deadline.isBefore(weekStart)) {
                return "Deadline has already passed before this week";
            }
            return "No allowed day available before the task deadline";
        }
        if (!hadDayWithinStressBudget) {
            return "Daily stress budget exceeded on all allowed days";
        }
        return "No free time slot long enough on allowed days";
    }

    private boolean isCommitmentActiveOn(FixedCommitment commitment, LocalDate date) {
        if (date.isBefore(commitment.getStartDate()) || date.isAfter(commitment.getEndDate())) {
            return false;
        }
        return PlanningItemService.parseDaysSet(commitment.getDaysOfWeek()).contains(date.getDayOfWeek());
    }

    private ScheduledBlockDto toScheduledBlockDto(ScheduledBlock block) {
        Task task = block.getTask();
        TaskCategory category = task.getCategory();
        return new ScheduledBlockDto(
                block.getId(),
                task.getId(),
                task.getTitle(),
                category.getId(),
                category.getName(),
                category.getColorHex(),
                block.getDate(),
                block.getStartTime(),
                block.getEndTime(),
                block.getStressLoad(),
                block.getStatus(),
                task.isMandatory(),
                task.getImportance()
        );
    }

    private ScheduleRunLogDto toRunLogDto(ScheduleRunLog log) {
        return new ScheduleRunLogDto(
                log.getId(),
                log.getWeekStartDate(),
                log.getExecutedAt(),
                log.getScheduledTaskCount(),
                log.getUnscheduledTaskCount(),
                log.getTotalStressAssigned()
        );
    }

    private static int toMinutes(LocalTime time) {
        return time.getHour() * 60 + time.getMinute();
    }

    private static LocalTime fromMinutes(int totalMinutes) {
        return LocalTime.of(totalMinutes / 60, totalMinutes % 60);
    }

    private record TimeInterval(int startMin, int endMin) {
        int length() {
            return endMin - startMin;
        }
    }

    private record PlacementCandidate(int dayIndex, int startMin, double score) {
    }

    private static class DaySlotState {
        final LocalDate date;
        final int dayStartMin;
        final int dayEndMin;
        List<TimeInterval> freeIntervals = new ArrayList<>();
        int fixedStress = 0;
        int scheduledStress = 0;

        DaySlotState(LocalDate date, int dayStartMin, int dayEndMin) {
            this.date = date;
            this.dayStartMin = dayStartMin;
            this.dayEndMin = dayEndMin;
            this.freeIntervals.add(new TimeInterval(dayStartMin, dayEndMin));
        }

        int totalStress() {
            return fixedStress + scheduledStress;
        }

        void subtractInterval(int rawRemoveStart, int rawRemoveEnd) {
            int removeStart = Math.max(dayStartMin, rawRemoveStart);
            int removeEnd = Math.min(dayEndMin, rawRemoveEnd);
            if (removeStart >= removeEnd) {
                return;
            }

            List<TimeInterval> updated = new ArrayList<>();
            for (TimeInterval current : freeIntervals) {
                if (removeEnd <= current.startMin || removeStart >= current.endMin) {
                    updated.add(current);
                } else {
                    if (current.startMin < removeStart) {
                        updated.add(new TimeInterval(current.startMin, removeStart));
                    }
                    if (removeEnd < current.endMin) {
                        updated.add(new TimeInterval(removeEnd, current.endMin));
                    }
                }
            }
            this.freeIntervals = updated;
        }
    }
}