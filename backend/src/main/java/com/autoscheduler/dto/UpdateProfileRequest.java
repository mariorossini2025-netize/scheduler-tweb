package com.autoscheduler.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record UpdateProfileRequest(
        @Min(value = 20, message = "Daily stress budget must be at least 20")
        @Max(value = 500, message = "Daily stress budget cannot exceed 500")
        int dailyStressBudget,

        @Min(value = 5, message = "Day start hour must be between 5 and 22")
        @Max(value = 22, message = "Day start hour must be between 5 and 22")
        int dayStartHour,

        @Min(value = 6, message = "Day end hour must be between 6 and 23")
        @Max(value = 23, message = "Day end hour must be between 6 and 23")
        int dayEndHour,

        @Min(value = 0, message = "Break minutes cannot be negative")
        @Max(value = 60, message = "Break minutes cannot exceed 60")
        int breakMinutesBetweenBlocks
) {
}