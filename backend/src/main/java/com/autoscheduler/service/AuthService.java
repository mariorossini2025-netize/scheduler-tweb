package com.autoscheduler.service;

import com.autoscheduler.dto.LoginRequest;
import com.autoscheduler.dto.LoginResponse;
import com.autoscheduler.dto.UserSummaryDto;
import com.autoscheduler.exception.ForbiddenException;
import com.autoscheduler.exception.UnauthorizedException;
import com.autoscheduler.model.AppUser;
import com.autoscheduler.model.UserRole;
import com.autoscheduler.repository.AppUserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AuthService {

    private final AppUserRepository appUserRepository;
    private final Map<String, Long> activeSessions = new ConcurrentHashMap<>();

    public AuthService(AppUserRepository appUserRepository) {
        this.appUserRepository = appUserRepository;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        AppUser user = appUserRepository.findByUsername(request.username().trim())
                .orElseThrow(() -> new UnauthorizedException("Invalid username or password"));

        if (!user.getPassword().equals(request.password())) {
            throw new UnauthorizedException("Invalid username or password");
        }

        String token = UUID.randomUUID().toString();
        activeSessions.put(token, user.getId());
        return new LoginResponse(token, toUserSummary(user));
    }

    public void logout(String token) {
        if (token != null && !token.isBlank()) {
            activeSessions.remove(token.trim());
        }
    }

    @Transactional(readOnly = true)
    public UserSummaryDto getCurrentUserSummary(String token) {
        AppUser user = requireAuthenticatedUser(token);
        return toUserSummary(user);
    }

    @Transactional(readOnly = true)
    public AppUser requireAuthenticatedUser(String token) {
        if (token == null || token.isBlank()) {
            throw new UnauthorizedException("Authentication token is missing");
        }

        Long userId = activeSessions.get(token.trim());
        if (userId == null) {
            throw new UnauthorizedException("Session is invalid or expired");
        }

        return appUserRepository.findById(userId)
                .orElseThrow(() -> new UnauthorizedException("Authenticated user no longer exists"));
    }

    @Transactional(readOnly = true)
    public AppUser requireRole(String token, UserRole requiredRole) {
        AppUser user = requireAuthenticatedUser(token);
        if (user.getRole() != requiredRole) {
            throw new ForbiddenException("Access denied: required role " + requiredRole);
        }
        return user;
    }

    public UserSummaryDto toUserSummary(AppUser user) {
        Long coordinatorId = user.getCoordinator() != null ? user.getCoordinator().getId() : null;
        return new UserSummaryDto(
                user.getId(),
                user.getUsername(),
                user.getFullName(),
                user.getRole(),
                coordinatorId
        );
    }
}