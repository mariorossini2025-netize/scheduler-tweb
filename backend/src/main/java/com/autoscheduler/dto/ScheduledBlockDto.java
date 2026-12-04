package com.autoscheduler.dto;

import com.autoscheduler.model.BlockStatus;

import java.time.LocalDate;
import java.time.LocalTime;

public record ScheduledBlockDto(
        Long id,
        Long taskId,
        String taskTitle,
        Long categoryId,
        String categoryName,
        String categoryColorHex,
        LocalDate date,
        LocalTime startTime,
        LocalTime endTime,
        int stressLoad,
        BlockStatus status,
        boolean mandatory,
        int importance
) {
}