package com.autoscheduler.dto;

public record LoginResponse(
        String token,
        UserSummaryDto user
) {
}
