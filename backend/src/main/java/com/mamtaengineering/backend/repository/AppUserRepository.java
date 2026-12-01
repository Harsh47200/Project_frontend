package com.mamtaengineering.backend.repository;

import com.mamtaengineering.backend.entity.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {

    @Query(value = """
            SELECT id, username, password_hash, full_name, role, is_active, created_at, updated_at
            FROM users
            WHERE LOWER(username) = LOWER(:username) AND is_active = TRUE
            LIMIT 1
            """, nativeQuery = true)
    Optional<AppUser> findActiveByUsernameNative(@Param("username") String username);

    @Query(value = "SELECT id, username, password_hash, full_name, role, is_active, created_at, updated_at FROM users ORDER BY id ASC", nativeQuery = true)
    List<AppUser> findAllUsersNative();

    Optional<AppUser> findByUsernameIgnoreCase(String username);
}

