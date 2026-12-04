package com.autoscheduler.dto;

import java.time.LocalDate;

public record DailyStressSummaryDto(
        LocalDate date,
        String dayOfWeek,
        int fixedStress,
        int scheduledStress,
        int totalStress,
        int budget,
        boolean overloaded
) {
}