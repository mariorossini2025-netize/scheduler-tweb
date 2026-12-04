package com.autoscheduler.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record ScheduleRunLogDto(
        Long id,
        LocalDate weekStartDate,
        LocalDateTime executedAt,
        int scheduledTaskCount,
        int unscheduledTaskCount,
        int totalStressAssigned
) {
}