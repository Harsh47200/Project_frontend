package com.mamtaengineering.backend.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "user_sessions")
public class UserSession {

    @Id
    @Column(length = 64)
    private String token;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(nullable = false, length = 80)
    private String username;

    @Column(nullable = false, length = 30)
    private String role;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    public UserSession() {}

    public UserSession(String token, Long userId, String username, String role, Instant expiresAt) {
        this.token = token;
        this.userId = userId;
        this.username = username;
        this.role = role;
        this.expiresAt = expiresAt;
    }

    public String getToken() { return token; }
    public Long getUserId() { return userId; }
    public String getUsername() { return username; }
    public String getRole() { return role; }
    public Instant getExpiresAt() { return expiresAt; }
}

