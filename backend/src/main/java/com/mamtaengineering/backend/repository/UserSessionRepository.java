package com.mamtaengineering.backend.repository;

import com.mamtaengineering.backend.entity.UserSession;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;

public interface UserSessionRepository extends JpaRepository<UserSession, String> {
    void deleteByExpiresAtBefore(Instant cutoff);
}

