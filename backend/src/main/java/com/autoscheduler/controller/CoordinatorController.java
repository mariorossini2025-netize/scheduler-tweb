package com.autoscheduler.controller;

import com.autoscheduler.dto.*;
import com.autoscheduler.model.AppUser;
import com.autoscheduler.model.UserRole;
import com.autoscheduler.service.AuthService;
import com.autoscheduler.service.CoordinatorService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/coordinator")
public class CoordinatorController {

    private final AuthService authService;
    private final CoordinatorService coordinatorService;

    public CoordinatorController(AuthService authService, CoordinatorService coordinatorService) {
        this.authService = authService;
        this.coordinatorService = coordinatorService;
    }

    @GetMapping("/users")
    public ResponseEntity<List<SupervisedUserOverviewDto>> getSupervisedUsers(
            @RequestHeader(value = AuthController.AUTH_HEADER, required = false) String token,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate weekStart
    ) {
        AppUser coordinator = authService.requireRole(token, UserRole.COORDINATOR);
        return ResponseEntity.ok(coordinatorService.getSupervisedUsersOverview(coordinator, weekStart));
    }

    @GetMapping("/users/{userId}/schedule")
    public ResponseEntity<WeeklyScheduleResponse> getSupervisedUserSchedule(
            @RequestHeader(value = AuthController.AUTH_HEADER, required = false) String token,
            @PathVariable Long userId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate weekStart
    ) {
        AppUser coordinator = authService.requireRole(token, UserRole.COORDINATOR);
        return ResponseEntity.ok(coordinatorService.getSupervisedUserSchedule(coordinator, userId, weekStart));
    }

    @PostMapping("/users/{userId}/schedule/generate")
    public ResponseEntity<WeeklyScheduleResponse> generateSupervisedUserSchedule(
            @RequestHeader(value = AuthController.AUTH_HEADER, required = false) String token,
            @PathVariable Long userId,
            @Valid @RequestBody GenerateScheduleRequest request
    ) {
        AppUser coordinator = authService.requireRole(token, UserRole.COORDINATOR);
        return ResponseEntity.ok(
                coordinatorService.generateSupervisedUserSchedule(coordinator, userId, request.weekStart())
        );
    }

    @PostMapping("/users/{userId}/tasks")
    public ResponseEntity<TaskDto> assignMandatoryTask(
            @RequestHeader(value = AuthController.AUTH_HEADER, required = false) String token,
            @PathVariable Long userId,
            @Valid @RequestBody TaskRequest request
    ) {
        AppUser coordinator = authService.requireRole(token, UserRole.COORDINATOR);
        TaskDto created = coordinatorService.assignMandatoryTask(coordinator, userId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/users/{userId}/commitments")
    public ResponseEntity<FixedCommitmentDto> assignMandatoryCommitment(
            @RequestHeader(value = AuthController.AUTH_HEADER, required = false) String token,
            @PathVariable Long userId,
            @Valid @RequestBody FixedCommitmentRequest request
    ) {
        AppUser coordinator = authService.requireRole(token, UserRole.COORDINATOR);
        FixedCommitmentDto created = coordinatorService.assignMandatoryCommitment(coordinator, userId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @DeleteMapping("/items/{type}/{id}")
    public ResponseEntity<Void> deleteMandatoryItem(
            @RequestHeader(value = AuthController.AUTH_HEADER, required = false) String token,
            @PathVariable String type,
            @PathVariable Long id
    ) {
        AppUser coordinator = authService.requireRole(token, UserRole.COORDINATOR);
        coordinatorService.deleteMandatoryItem(coordinator, type, id);
        return ResponseEntity.noContent().build();
    }
}