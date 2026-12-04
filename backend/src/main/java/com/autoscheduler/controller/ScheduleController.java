package com.autoscheduler.controller;

import com.autoscheduler.dto.*;
import com.autoscheduler.model.AppUser;
import com.autoscheduler.service.AuthService;
import com.autoscheduler.service.HeuristicSchedulerService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/schedule")
public class ScheduleController {

    private final AuthService authService;
    private final HeuristicSchedulerService schedulerService;

    public ScheduleController(AuthService authService, HeuristicSchedulerService schedulerService) {
        this.authService = authService;
        this.schedulerService = schedulerService;
    }

    @GetMapping
    public ResponseEntity<WeeklyScheduleResponse> getWeeklySchedule(
            @RequestHeader(value = AuthController.AUTH_HEADER, required = false) String token,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate weekStart
    ) {
        AppUser user = authService.requireAuthenticatedUser(token);
        return ResponseEntity.ok(schedulerService.getWeeklySchedule(user, weekStart));
    }

    @PostMapping("/generate")
    public ResponseEntity<WeeklyScheduleResponse> generateSchedule(
            @RequestHeader(value = AuthController.AUTH_HEADER, required = false) String token,
            @Valid @RequestBody GenerateScheduleRequest request
    ) {
        AppUser user = authService.requireAuthenticatedUser(token);
        return ResponseEntity.ok(schedulerService.generateWeeklySchedule(user, request.weekStart()));
    }

    @PatchMapping("/blocks/{id}/status")
    public ResponseEntity<ScheduledBlockDto> updateBlockStatus(
            @RequestHeader(value = AuthController.AUTH_HEADER, required = false) String token,
            @PathVariable Long id,
            @Valid @RequestBody UpdateBlockStatusRequest request
    ) {
        AppUser user = authService.requireAuthenticatedUser(token);
        return ResponseEntity.ok(schedulerService.updateBlockStatus(user, id, request.status()));
    }

    @GetMapping("/logs")
    public ResponseEntity<List<ScheduleRunLogDto>> getRunLogs(
            @RequestHeader(value = AuthController.AUTH_HEADER, required = false) String token
    ) {
        AppUser user = authService.requireAuthenticatedUser(token);
        return ResponseEntity.ok(schedulerService.getRecentLogs(user));
    }
}