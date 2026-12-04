package com.autoscheduler.dto;

import java.time.LocalDate;
import java.time.LocalTime;

public record FixedCommitmentInstanceDto(
        Long commitmentId,
        String title,
        String description,
        LocalDate date,
        LocalTime startTime,
        LocalTime endTime,
        int stressLoad,
        boolean mandatory,
        String createdByName
) {
}