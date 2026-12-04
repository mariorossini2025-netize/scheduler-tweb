package com.autoscheduler.dto;

import com.autoscheduler.model.UserRole;

public record UserSummaryDto(
        Long id,
        String username,
        String fullName,
        UserRole role,
        Long coordinatorId
) {
}