package com.autoscheduler.dto;

import java.time.LocalDate;
import java.util.List;

public record WeeklyScheduleResponse(
        LocalDate weekStart,
        LocalDate weekEnd,
        SchedulingProfileDto profile,
        List<FixedCommitmentInstanceDto> commitmentInstances,
        List<ScheduledBlockDto> scheduledBlocks,
        List<DailyStressSummaryDto> dailyStressSummaries,
        List<UnscheduledTaskDto> unscheduledTasks,
        ScheduleRunLogDto lastRunLog
) {
}