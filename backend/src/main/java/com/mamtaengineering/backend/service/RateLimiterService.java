package com.mamtaengineering.backend.service;

import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class RateLimiterService {

    private static final int MAX_REQUESTS = 5;
    private static final long WINDOW_SECONDS = 600; // 10 minutes

    private final Map<String, Deque<Instant>> requestTimestamps = new ConcurrentHashMap<>();

    public synchronized boolean isAllowed(String clientKey) {
        Instant now = Instant.now();
        Instant cutoff = now.minusSeconds(WINDOW_SECONDS);

        Deque<Instant> timestamps = requestTimestamps.computeIfAbsent(clientKey, k -> new ArrayDeque<>());
        while (!timestamps.isEmpty() && timestamps.peekFirst().isBefore(cutoff)) {
            timestamps.pollFirst();
        }

        if (timestamps.size() >= MAX_REQUESTS) {
            return false;
        }
        timestamps.addLast(now);
        return true;
    }
}

