package com.autoscheduler.dto;

public record UnscheduledTaskDto(
        TaskDto task,
        String reason
) {
}