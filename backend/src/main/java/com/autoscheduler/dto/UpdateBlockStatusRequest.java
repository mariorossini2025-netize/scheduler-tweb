package com.autoscheduler.dto;

import com.autoscheduler.model.BlockStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateBlockStatusRequest(
        @NotNull(message = "Block status is required")
        BlockStatus status
) {
}