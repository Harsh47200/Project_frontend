package com.mamtaengineering.backend.controller;

import com.mamtaengineering.backend.dto.MaintenanceCreateDto;
import com.mamtaengineering.backend.dto.MaintenanceResponseDto;
import com.mamtaengineering.backend.entity.MaintenanceRequestImage;
import com.mamtaengineering.backend.service.MaintenanceRequestService;
import com.mamtaengineering.backend.service.RateLimiterService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/maintenance-requests")
@Tag(name = "Maintenance Requests", description = "Public maintenance/service request submission and tracking")
public class MaintenanceRequestController {

    private final MaintenanceRequestService requestService;
    private final RateLimiterService rateLimiterService;

    public MaintenanceRequestController(
            MaintenanceRequestService requestService,
            RateLimiterService rateLimiterService
    ) {
        this.requestService = requestService;
        this.rateLimiterService = rateLimiterService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Submit a new maintenance/service request with optional photos (max 3, 5MB each)")
    public ResponseEntity<Map<String, Object>> createRequest(
            @Valid @RequestPart("data") MaintenanceCreateDto dto,
            @RequestPart(value = "images", required = false) List<MultipartFile> images,
            HttpServletRequest httpRequest
    ) {
        String clientIp = extractClientIp(httpRequest);
        if (!rateLimiterService.isAllowed("mr:" + clientIp)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many requests. Please wait a few minutes before submitting again.");
        }

        MaintenanceResponseDto created = requestService.createRequest(dto, images);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "status", "success",
                "message", "Maintenance request submitted successfully!",
                "requestNo", created.getRequestNo(),
                "data", created
        ));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Track a maintenance request by Request ID (e.g. MR-2026-000001) or numeric ID")
    public ResponseEntity<Map<String, Object>> trackRequest(@PathVariable String id) {
        MaintenanceResponseDto dto = requestService.trackRequest(id);
        return ResponseEntity.ok(Map.of(
                "status", "success",
                "data", dto
        ));
    }

    @GetMapping("/by-mobile/{mobile}")
    @Operation(summary = "List all maintenance requests for a 10-digit Indian mobile number")
    public ResponseEntity<Map<String, Object>> trackByMobile(@PathVariable String mobile) {
        List<MaintenanceResponseDto> list = requestService.trackByMobile(mobile);
        return ResponseEntity.ok(Map.of(
                "status", "success",
                "count", list.size(),
                "data", list
        ));
    }

    @GetMapping("/{id}/images/{imageId}")
    @Operation(summary = "Download/view an uploaded maintenance request image")
    public ResponseEntity<byte[]> getImage(@PathVariable Long id, @PathVariable Long imageId) {
        MaintenanceRequestImage img = requestService.getImage(id, imageId);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + img.getFileName() + "\"")
                .contentType(MediaType.parseMediaType(img.getContentType()))
                .body(img.getImageData());
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}

