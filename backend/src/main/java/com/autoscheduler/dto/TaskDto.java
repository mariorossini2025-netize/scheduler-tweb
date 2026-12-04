package com.autoscheduler.dto;

import com.autoscheduler.model.PreferredTimeSlot;
import com.autoscheduler.model.TaskStatus;

import java.time.LocalDate;
import java.util.List;

public record TaskDto(
        Long id,
        Long ownerUserId,
        Long createdById,
        String createdByName,
        Long categoryId,
        String categoryName,
        String categoryColorHex,
        String title,
        String description,
        int estimatedMinutes,
        int stressPerHour,
        int totalStress,
        int importance,
        LocalDate deadline,
        PreferredTimeSlot preferredTimeSlot,
        List<String> allowedDays,
        TaskStatus status,
        boolean mandatory
) {
}