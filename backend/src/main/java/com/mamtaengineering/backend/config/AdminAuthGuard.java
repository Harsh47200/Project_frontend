package com.mamtaengineering.backend.config;

import com.mamtaengineering.backend.entity.User;
import com.mamtaengineering.backend.entity.UserSession;
import com.mamtaengineering.backend.repository.UserRepository;
import com.mamtaengineering.backend.repository.UserSessionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.UUID;

@Component
public class AdminAuthGuard {

    private static final long SESSION_TTL_SECONDS = 12 * 3600; // 12 hours

    private final UserRepository userRepository;
    private final UserSessionRepository sessionRepository;

    public AdminAuthGuard(UserRepository userRepository, UserSessionRepository sessionRepository) {
        this.userRepository = userRepository;
        this.sessionRepository = sessionRepository;
    }

    @Transactional
    public String authenticate(String username, String password) {
        if (username == null || username.isBlank() || password == null || password.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Username and password are required");
        }
        User user = userRepository.findActiveByUsernameNative(username.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid username or password"));

        String inputHash = sha256Hex(password);
        boolean matches = MessageDigest.isEqual(
                inputHash.getBytes(StandardCharsets.UTF_8),
                user.getPasswordHash().trim().toLowerCase().getBytes(StandardCharsets.UTF_8)
        );
        if (!matches) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid username or password");
        }
        if (!"ADMIN".equalsIgnoreCase(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Admin role required");
        }

        String token = UUID.randomUUID().toString();
        sessionRepository.save(new UserSession(
                token, user.getId(), user.getUsername(), user.getRole(),
                Instant.now().plusSeconds(SESSION_TTL_SECONDS)
        ));
        return token;
    }

    @Transactional(readOnly = true)
    public Long verify(String token) {
        if (token == null || token.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Admin session token is required");
        }
        String cleanToken = token.replaceFirst("^Bearer\\s+", "").trim();
        UserSession session = sessionRepository.findById(cleanToken)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Session expired or invalid. Please log in again."));
        if (session.getExpiresAt().isBefore(Instant.now())) {
            sessionRepository.deleteById(cleanToken);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session expired or invalid. Please log in again.");
        }
        return session.getUserId();
    }

    @Transactional
    public void logout(String token) {
        if (token != null && !token.isBlank()) {
            sessionRepository.deleteById(token.replaceFirst("^Bearer\\s+", "").trim());
        }
    }

    public static String sha256Hex(String raw) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(raw.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(digest.length * 2);
            for (byte b : digest) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
