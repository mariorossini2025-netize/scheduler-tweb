package com.autoscheduler.dto;

public record SupervisedUserOverviewDto(
        Long id,
        String username,
        String fullName,
        int dailyStressBudget,
        long pendingTaskCount,
        long scheduledTaskCount,
        long completedTaskCount,
        long mandatoryItemCount,
        int weeklyTotalStress,
        int maxDailyStress,
        boolean hasOverloadedDay
) {
}