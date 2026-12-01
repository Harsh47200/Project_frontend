package com.mamtaengineering.backend.controller;

import com.mamtaengineering.backend.config.AdminAuthGuard;
import com.mamtaengineering.backend.dto.AdminMaintenanceDtos.*;
import com.mamtaengineering.backend.dto.MaintenanceResponseDto;
import com.mamtaengineering.backend.entity.MaintenanceStatus;
import com.mamtaengineering.backend.service.MaintenanceCatalogService;
import com.mamtaengineering.backend.service.MaintenanceRequestService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@Tag(name = "Admin Maintenance & Catalog", description = "Admin-only management of maintenance requests and service catalog")
public class AdminMaintenanceController {

    private final AdminAuthGuard adminAuthGuard;
    private final MaintenanceRequestService requestService;
    private final MaintenanceCatalogService catalogService;

    public AdminMaintenanceController(
            AdminAuthGuard adminAuthGuard,
            MaintenanceRequestService requestService,
            MaintenanceCatalogService catalogService
    ) {
        this.adminAuthGuard = adminAuthGuard;
        this.requestService = requestService;
        this.catalogService = catalogService;
    }

    // --- Maintenance Requests Admin ---

    @GetMapping("/maintenance-requests")
    @Operation(summary = "List/filter/paginate maintenance requests")
    public Page<MaintenanceResponseDto> listRequests(
            @RequestHeader(value = "X-Admin-Token", required = false) String adminToken,
            @RequestParam(required = false) Long brandId,
            @RequestParam(required = false) MaintenanceStatus status,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size
    ) {
        adminAuthGuard.verify(adminToken);
        return requestService.listRequests(brandId, status, state, fromDate, toDate, search, page, size);
    }

    @GetMapping("/maintenance-requests/stats")
    @Operation(summary = "Dashboard counts by status, brand, and state")
    public Map<String, Object> getStats(
            @RequestHeader(value = "X-Admin-Token", required = false) String adminToken
    ) {
        adminAuthGuard.verify(adminToken);
        return requestService.getStats();
    }

    @PatchMapping("/maintenance-requests/{id}/status")
    @Operation(summary = "Update maintenance request status and log history")
    public MaintenanceResponseDto updateStatus(
            @RequestHeader(value = "X-Admin-Token", required = false) String adminToken,
            @PathVariable Long id,
            @Valid @RequestBody StatusUpdateDto dto
    ) {
        adminAuthGuard.verify(adminToken);
        return requestService.updateStatus(id, dto);
    }

    @PatchMapping("/maintenance-requests/{id}/assign")
    @Operation(summary = "Assign technician and priority to maintenance request")
    public MaintenanceResponseDto assignTechnician(
            @RequestHeader(value = "X-Admin-Token", required = false) String adminToken,
            @PathVariable Long id,
            @Valid @RequestBody AssignDto dto
    ) {
        adminAuthGuard.verify(adminToken);
        return requestService.assignTechnician(id, dto);
    }

    @PatchMapping("/maintenance-requests/{id}/notes")
    @Operation(summary = "Update internal admin notes")
    public MaintenanceResponseDto updateNotes(
            @RequestHeader(value = "X-Admin-Token", required = false) String adminToken,
            @PathVariable Long id,
            @Valid @RequestBody NotesDto dto
    ) {
        adminAuthGuard.verify(adminToken);
        return requestService.updateNotes(id, dto);
    }

    @DeleteMapping("/maintenance-requests/{id}")
    @Operation(summary = "Soft delete a maintenance request")
    public Map<String, String> softDelete(
            @RequestHeader(value = "X-Admin-Token", required = false) String adminToken,
            @PathVariable Long id
    ) {
        adminAuthGuard.verify(adminToken);
        requestService.softDelete(id);
        return Map.of("status", "success", "message", "Request deleted");
    }

    @GetMapping("/maintenance-requests/export")
    @Operation(summary = "Export filtered maintenance requests to Excel-compatible CSV")
    public ResponseEntity<byte[]> exportCsv(
            @RequestHeader(value = "X-Admin-Token", required = false) String adminToken,
            @RequestParam(required = false) Long brandId,
            @RequestParam(required = false) MaintenanceStatus status,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String search
    ) {
        adminAuthGuard.verify(adminToken);
        String csv = requestService.exportCsv(brandId, status, state, fromDate, toDate, search);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"maintenance-requests.csv\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(csv.getBytes(StandardCharsets.UTF_8));
    }

    // --- Catalog CRUD (Brands, Models, Service Types) ---

    @GetMapping("/brands")
    public List<Map<String, Object>> listAllBrands(@RequestHeader(value = "X-Admin-Token", required = false) String adminToken) {
        adminAuthGuard.verify(adminToken);
        return catalogService.getAllBrands();
    }

    @PostMapping("/brands")
    public Map<String, Object> createBrand(
            @RequestHeader(value = "X-Admin-Token", required = false) String adminToken,
            @Valid @RequestBody BrandDto dto
    ) {
        adminAuthGuard.verify(adminToken);
        return catalogService.createBrand(dto);
    }

    @PutMapping("/brands/{id}")
    public Map<String, Object> updateBrand(
            @RequestHeader(value = "X-Admin-Token", required = false) String adminToken,
            @PathVariable Long id,
            @Valid @RequestBody BrandDto dto
    ) {
        adminAuthGuard.verify(adminToken);
        return catalogService.updateBrand(id, dto);
    }

    @GetMapping("/models")
    public List<Map<String, Object>> listAllModels(
            @RequestHeader(value = "X-Admin-Token", required = false) String adminToken,
            @RequestParam(required = false) Long brandId
    ) {
        adminAuthGuard.verify(adminToken);
        return catalogService.getAllModels(brandId);
    }

    @PostMapping("/models")
    public Map<String, Object> createModel(
            @RequestHeader(value = "X-Admin-Token", required = false) String adminToken,
            @Valid @RequestBody ModelDto dto
    ) {
        adminAuthGuard.verify(adminToken);
        return catalogService.createModel(dto);
    }

    @PutMapping("/models/{id}")
    public Map<String, Object> updateModel(
            @RequestHeader(value = "X-Admin-Token", required = false) String adminToken,
            @PathVariable Long id,
            @Valid @RequestBody ModelDto dto
    ) {
        adminAuthGuard.verify(adminToken);
        return catalogService.updateModel(id, dto);
    }

    @PatchMapping("/models/{id}/toggle")
    public Map<String, Object> toggleModel(
            @RequestHeader(value = "X-Admin-Token", required = false) String adminToken,
            @PathVariable Long id
    ) {
        adminAuthGuard.verify(adminToken);
        return catalogService.toggleModel(id);
    }

    @GetMapping("/service-types")
    public List<Map<String, Object>> listAllServiceTypes(
            @RequestHeader(value = "X-Admin-Token", required = false) String adminToken,
            @RequestParam(required = false) Long brandId
    ) {
        adminAuthGuard.verify(adminToken);
        return catalogService.getAllServiceTypes(brandId);
    }

    @PostMapping("/service-types")
    public Map<String, Object> createServiceType(
            @RequestHeader(value = "X-Admin-Token", required = false) String adminToken,
            @Valid @RequestBody ServiceTypeDto dto
    ) {
        adminAuthGuard.verify(adminToken);
        return catalogService.createServiceType(dto);
    }

    @PutMapping("/service-types/{id}")
    public Map<String, Object> updateServiceType(
            @RequestHeader(value = "X-Admin-Token", required = false) String adminToken,
            @PathVariable Long id,
            @Valid @RequestBody ServiceTypeDto dto
    ) {
        adminAuthGuard.verify(adminToken);
        return catalogService.updateServiceType(id, dto);
    }

    @PatchMapping("/service-types/{id}/toggle")
    public Map<String, Object> toggleServiceType(
            @RequestHeader(value = "X-Admin-Token", required = false) String adminToken,
            @PathVariable Long id
    ) {
        adminAuthGuard.verify(adminToken);
        return catalogService.toggleServiceType(id);
    }
}

