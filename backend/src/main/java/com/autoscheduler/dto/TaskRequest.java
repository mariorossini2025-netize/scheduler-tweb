package com.autoscheduler.dto;

import com.autoscheduler.model.PreferredTimeSlot;
import com.autoscheduler.model.TaskStatus;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.util.List;

public record TaskRequest(
        @NotNull(message = "Category is required")
        Long categoryId,

        @NotBlank(message = "Title is required")
        @Size(max = 120, message = "Title cannot exceed 120 characters")
        String title,

        @Size(max = 500, message = "Description cannot exceed 500 characters")
        String description,

        @Min(value = 15, message = "Estimated duration must be at least 15 minutes")
        @Max(value = 480, message = "Estimated duration cannot exceed 480 minutes")
        int estimatedMinutes,

        @Min(value = 1, message = "Stress per hour must be at least 1")
        @Max(value = 100, message = "Stress per hour cannot exceed 100")
        int stressPerHour,

        @Min(value = 1, message = "Importance must be between 1 and 5")
        @Max(value = 5, message = "Importance must be between 1 and 5")
        int importance,

        LocalDate deadline,

        @NotNull(message = "Preferred time slot is required")
        PreferredTimeSlot preferredTimeSlot,

        @NotEmpty(message = "Select at least one allowed day")
        List<String> allowedDays,

        TaskStatus status
) {
}