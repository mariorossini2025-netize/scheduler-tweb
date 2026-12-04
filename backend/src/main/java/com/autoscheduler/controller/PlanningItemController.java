package com.autoscheduler.controller;

import com.autoscheduler.dto.*;
import com.autoscheduler.model.AppUser;
import com.autoscheduler.model.TaskStatus;
import com.autoscheduler.service.AuthService;
import com.autoscheduler.service.PlanningItemService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api")
public class PlanningItemController {

    private final AuthService authService;
    private final PlanningItemService planningItemService;

    public PlanningItemController(AuthService authService, PlanningItemService planningItemService) {
        this.authService = authService;
        this.planningItemService = planningItemService;
    }

    @GetMapping("/categories")
    public ResponseEntity<List<TaskCategoryDto>> getCategories(
            @RequestHeader(value = AuthController.AUTH_HEADER, required = false) String token
    ) {
        authService.requireAuthenticatedUser(token);
        return ResponseEntity.ok(planningItemService.getAllCategories());
    }

    @GetMapping("/profile")
    public ResponseEntity<SchedulingProfileDto> getProfile(
            @RequestHeader(value = AuthController.AUTH_HEADER, required = false) String token
    ) {
        AppUser user = authService.requireAuthenticatedUser(token);
        return ResponseEntity.ok(planningItemService.getProfile(user));
    }

    @PutMapping("/profile")
    public ResponseEntity<SchedulingProfileDto> updateProfile(
            @RequestHeader(value = AuthController.AUTH_HEADER, required = false) String token,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        AppUser user = authService.requireAuthenticatedUser(token);
        return ResponseEntity.ok(planningItemService.updateProfile(user, request));
    }

    @GetMapping("/tasks")
    public ResponseEntity<List<TaskDto>> getTasks(
            @RequestHeader(value = AuthController.AUTH_HEADER, required = false) String token,
            @RequestParam(required = false) TaskStatus status,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Boolean mandatory
    ) {
        AppUser user = authService.requireAuthenticatedUser(token);
        return ResponseEntity.ok(planningItemService.getTasks(user, status, categoryId, mandatory));
    }

    @PostMapping("/tasks")
    public ResponseEntity<TaskDto> createTask(
            @RequestHeader(value = AuthController.AUTH_HEADER, required = false) String token,
            @Valid @RequestBody TaskRequest request
    ) {
        AppUser user = authService.requireAuthenticatedUser(token);
        TaskDto created = planningItemService.createTask(user, user, request, false);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/tasks/{id}")
    public ResponseEntity<TaskDto> updateTask(
            @RequestHeader(value = AuthController.AUTH_HEADER, required = false) String token,
            @PathVariable Long id,
            @Valid @RequestBody TaskRequest request
    ) {
        AppUser user = authService.requireAuthenticatedUser(token);
        return ResponseEntity.ok(planningItemService.updateTask(user, id, request));
    }

    @DeleteMapping("/tasks/{id}")
    public ResponseEntity<Void> deleteTask(
            @RequestHeader(value = AuthController.AUTH_HEADER, required = false) String token,
            @PathVariable Long id
    ) {
        AppUser user = authService.requireAuthenticatedUser(token);
        planningItemService.deleteTask(user, id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/commitments")
    public ResponseEntity<List<FixedCommitmentDto>> getCommitments(
            @RequestHeader(value = AuthController.AUTH_HEADER, required = false) String token,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate weekStart
    ) {
        AppUser user = authService.requireAuthenticatedUser(token);
        return ResponseEntity.ok(planningItemService.getCommitments(user, weekStart));
    }

    @PostMapping("/commitments")
    public ResponseEntity<FixedCommitmentDto> createCommitment(
            @RequestHeader(value = AuthController.AUTH_HEADER, required = false) String token,
            @Valid @RequestBody FixedCommitmentRequest request
    ) {
        AppUser user = authService.requireAuthenticatedUser(token);
        FixedCommitmentDto created = planningItemService.createCommitment(user, user, request, false);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @DeleteMapping("/commitments/{id}")
    public ResponseEntity<Void> deleteCommitment(
            @RequestHeader(value = AuthController.AUTH_HEADER, required = false) String token,
            @PathVariable Long id
    ) {
        AppUser user = authService.requireAuthenticatedUser(token);
        planningItemService.deleteCommitment(user, id);
        return ResponseEntity.noContent().build();
    }
}