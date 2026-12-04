package com.autoscheduler.exception;

import java.time.Instant;
import java.util.Map;

public record ApiErrorResponse(
        int status,
        String error,
        String message,
        Map<String, String> fieldErrors,
        Instant timestamp
){
    public static ApiErrorResponse of(int status, String error, String message) {
        return new ApiErrorResponse(status, error, message, Map.of(), Instant.now());
    }

    public static ApiErrorResponse ofValidation(String message, Map<String, String> fieldErrors) {
        return new ApiErrorResponse(400, "Bad Request", message, fieldErrors, Instant.now());
    }
}
