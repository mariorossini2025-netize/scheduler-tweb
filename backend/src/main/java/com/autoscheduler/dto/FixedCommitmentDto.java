package com.autoscheduler.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public record FixedCommitmentDto(
        Long id,
        Long ownerUserId,
        Long createdById,
        String createdByName,
        String title,
        String description,
        LocalDate startDate,
        LocalDate endDate,
        List<String> daysOfWeek,
        LocalTime startTime,
        LocalTime endTime,
        int stressPerHour,
        int sessionStress,
        boolean mandatory
) {
}