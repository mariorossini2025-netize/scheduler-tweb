package com.autoscheduler.controller;


import com.autoscheduler.dto.LoginRequest;
import com.autoscheduler.dto.LoginResponse;
import com.autoscheduler.dto.UserSummaryDto;
import com.autoscheduler.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    public static final String AUTH_HEADER = "X-Auth-Token";
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @RequestHeader(value = AUTH_HEADER, required = false) String token
    ) {
        authService.logout(token);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public ResponseEntity<UserSummaryDto> me(
            @RequestHeader(value = AUTH_HEADER, required = false) String token
    ){
        return ResponseEntity.ok(authService.getCurrentUserSummary(token));
    }
}
