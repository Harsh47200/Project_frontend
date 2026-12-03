package com.mamtaengineering.backend.controller;

import com.mamtaengineering.backend.config.AdminAuthGuard;
import com.mamtaengineering.backend.dto.EmergencyContactDto;
import com.mamtaengineering.backend.dto.RentRequestDto;
import com.mamtaengineering.backend.entity.RentalRequest;
import com.mamtaengineering.backend.service.RentalRequestService;
import com.mamtaengineering.backend.service.ResendEmailService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ContactController {

    private final RentalRequestService rentalRequestService;
    private final ResendEmailService resendEmailService;
    private final AdminAuthGuard adminAuthGuard;

    public ContactController(RentalRequestService rentalRequestService,
                             ResendEmailService resendEmailService,
                             AdminAuthGuard adminAuthGuard) {
        this.rentalRequestService = rentalRequestService;
        this.resendEmailService = resendEmailService;
        this.adminAuthGuard = adminAuthGuard;
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "ok");
    }

    @PostMapping("/contact/rent-request")
    public ResponseEntity<Map<String, Object>> submitRentRequest(@Valid @RequestBody RentRequestDto dto) {
        RentalRequest saved = rentalRequestService.createAndNotify(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "status", "success",
                "message", "Your request has been submitted successfully!",
                "id", saved.getId(),
                "emailSent", saved.isEmailSent()
        ));
    }

    @GetMapping({"/contact/rent-requests", "/admin/rent-requests"})
    public List<RentalRequest> listRentRequests(
            @RequestHeader(value = "X-Admin-Token", required = false) String adminToken) {
        adminAuthGuard.verify(adminToken);
        return rentalRequestService.getAllRequests();
    }

    @PostMapping("/contact/emergency-email")
    public ResponseEntity<Map<String, Object>> emergencyEmail(
            @Valid @RequestBody EmergencyContactDto dto) {
        boolean sent = resendEmailService.sendEmergencyEmail(dto);
        return ResponseEntity.ok(Map.of(
                "status", "success",
                "message", "Emergency request received. We will contact you shortly.",
                "emailSent", sent
        ));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidation(MethodArgumentNotValidException ex) {
        String message = ex.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(err -> err.getDefaultMessage())
                .orElse("Invalid request data");
        return ResponseEntity.badRequest().body(Map.of(
                "status", "error",
                "message", message
        ));
    }
}

