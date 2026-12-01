package com.mamtaengineering.backend.controller;

import com.mamtaengineering.backend.config.AdminAuthGuard;
import com.mamtaengineering.backend.entity.AppUser;
import com.mamtaengineering.backend.repository.AppUserRepository;
import com.mamtaengineering.backend.util.InputSanitizer;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@Tag(name = "Admin Auth & Users", description = "Database-backed admin login, password change, and user management")
public class AdminAuthController {

    private final AdminAuthGuard authGuard;
    private final AppUserRepository userRepository;

    public AdminAuthController(AdminAuthGuard authGuard, AppUserRepository userRepository) {
        this.authGuard = authGuard;
        this.userRepository = userRepository;
    }

    public record LoginRequest(@NotBlank String username, @NotBlank String password) {}

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 6, max = 100, message = "New password must be at least 6 characters") String newPassword
    ) {}

    public record CreateUserRequest(
            @NotBlank @Size(min = 3, max = 80) String username,
            @NotBlank @Size(min = 6, max = 100) String password,
            @NotBlank @Size(min = 2, max = 120) String fullName
    ) {}

    @PostMapping("/auth/login")
    @Operation(summary = "Authenticate admin against users table and obtain session token")
    public Map<String, Object> login(@Valid @RequestBody LoginRequest req) {
        String token = authGuard.authenticate(req.username(), req.password());
        AppUser user = userRepository.findActiveByUsernameNative(req.username().trim()).orElseThrow();
        return Map.of(
                "status", "success",
                "token", token,
                "username", user.getUsername(),
                "fullName", user.getFullName(),
                "role", user.getRole()
        );
    }

    @PostMapping("/auth/logout")
    @Operation(summary = "Invalidate current admin session token")
    public Map<String, String> logout(@RequestHeader(value = "X-Admin-Token", required = false) String token) {
        authGuard.logout(token);
        return Map.of("status", "success");
    }

    @PostMapping("/auth/change-password")
    @Operation(summary = "Change logged-in admin password dynamically in users table")
    public Map<String, String> changePassword(
            @RequestHeader(value = "X-Admin-Token", required = false) String token,
            @Valid @RequestBody ChangePasswordRequest req
    ) {
        Long userId = authGuard.verify(token);
        AppUser user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        if (!AdminAuthGuard.sha256Hex(req.currentPassword()).equalsIgnoreCase(user.getPasswordHash())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        user.setPasswordHash(AdminAuthGuard.sha256Hex(req.newPassword()));
        userRepository.save(user);
        return Map.of("status", "success", "message", "Password updated successfully");
    }

    @GetMapping("/users")
    @Operation(summary = "List all admin users from users table")
    public List<Map<String, Object>> listUsers(
            @RequestHeader(value = "X-Admin-Token", required = false) String token
    ) {
        authGuard.verify(token);
        return userRepository.findAllUsersNative().stream()
                .map(this::toUserMap)
                .toList();
    }

    @PostMapping("/users")
    @Operation(summary = "Create a new admin user in users table")
    public Map<String, Object> createUser(
            @RequestHeader(value = "X-Admin-Token", required = false) String token,
            @Valid @RequestBody CreateUserRequest req
    ) {
        authGuard.verify(token);
        String username = InputSanitizer.clean(req.username());
        if (userRepository.findByUsernameIgnoreCase(username).isPresent()) {
            throw new IllegalArgumentException("Username '" + username + "' already exists");
        }
        AppUser u = new AppUser();
        u.setUsername(username);
        u.setFullName(InputSanitizer.clean(req.fullName()));
        u.setPasswordHash(AdminAuthGuard.sha256Hex(req.password()));
        u.setRole("ADMIN");
        u.setActive(true);
        return toUserMap(userRepository.save(u));
    }

    @PatchMapping("/users/{id}/toggle")
    @Operation(summary = "Enable or disable an admin user")
    public Map<String, Object> toggleUser(
            @RequestHeader(value = "X-Admin-Token", required = false) String token,
            @PathVariable Long id
    ) {
        Long currentUserId = authGuard.verify(token);
        if (currentUserId.equals(id)) {
            throw new IllegalArgumentException("You cannot disable your own active account");
        }
        AppUser u = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        u.setActive(!u.isActive());
        return toUserMap(userRepository.save(u));
    }

    private Map<String, Object> toUserMap(AppUser u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.getId());
        m.put("username", u.getUsername());
        m.put("fullName", u.getFullName());
        m.put("role", u.getRole());
        m.put("active", u.isActive());
        m.put("createdAt", u.getCreatedAt());
        return m;
    }
}

