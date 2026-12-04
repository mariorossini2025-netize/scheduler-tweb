package com.autoscheduler.dto;

public record TaskCategoryDto(
        Long id,
        String name,
        String colorHex,
        int defaultStressPerHour
) {
}