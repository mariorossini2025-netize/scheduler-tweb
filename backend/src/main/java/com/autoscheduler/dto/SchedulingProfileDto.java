package com.autoscheduler.dto;

public record SchedulingProfileDto(
        Long id,
        Long userId,
        int dailyStressBudget,
        int dayStartHour,
        int dayEndHour,
        int breakMinutesBetweenBlocks
) {
}