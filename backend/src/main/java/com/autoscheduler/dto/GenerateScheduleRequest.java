package com.autoscheduler.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record GenerateScheduleRequest(
        @NotNull(message = "Week start date is required")
        LocalDate weekStart
) {
}