package com.mamtaengineering.backend.dto;

import com.mamtaengineering.backend.entity.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class MaintenanceResponseDto {

    private Long id;
    private String requestNo;
    private String customerName;
    private String mobile;
    private String email;
    private Long brandId;
    private String brandName;
    private Long modelId;
    private String modelName;
    private Integer modelYear;
    private String serialNo;
    private String state;
    private String district;
    private String village;
    private String description;
    private LocalDate preferredDate;
    private String status;
    private String statusLabel;
    private String priority;
    private String assignedTo;
    private String adminNotes;
    private List<ServiceItem> services;
    private List<ImageItem> images;
    private List<HistoryItem> history;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public record ServiceItem(Long id, String name, String category) {}
    public record ImageItem(Long id, String fileName, String contentType, long fileSize, String url) {}
    public record HistoryItem(String oldStatus, String newStatus, String changedBy, String note, LocalDateTime changedAt) {}

    public static MaintenanceResponseDto fromEntity(MaintenanceRequest entity, boolean includePrivateFields) {
        MaintenanceResponseDto dto = new MaintenanceResponseDto();
        dto.id = entity.getId();
        dto.requestNo = entity.getRequestNo();
        dto.customerName = entity.getCustomerName();
        dto.mobile = includePrivateFields ? entity.getMobile() : maskMobile(entity.getMobile());
        dto.email = includePrivateFields ? entity.getEmail() : null;
        dto.brandId = entity.getBrand().getId();
        dto.brandName = entity.getBrand().getName();
        dto.modelId = entity.getModel().getId();
        dto.modelName = entity.getModel().getModelName();
        dto.modelYear = entity.getModelYear();
        dto.serialNo = entity.getSerialNo();
        dto.state = entity.getState();
        dto.district = entity.getDistrict();
        dto.village = entity.getVillage();
        dto.description = entity.getDescription();
        dto.preferredDate = entity.getPreferredDate();
        dto.status = entity.getStatus().name();
        dto.statusLabel = entity.getStatus().getLabel();
        dto.priority = entity.getPriority().name();
        dto.assignedTo = entity.getAssignedTo();
        dto.adminNotes = includePrivateFields ? entity.getAdminNotes() : null;
        dto.services = entity.getServiceTypes().stream()
                .map(s -> new ServiceItem(s.getId(), s.getName(), s.getCategory()))
                .toList();
        dto.images = entity.getImages().stream()
                .map(img -> new ImageItem(
                        img.getId(),
                        img.getFileName(),
                        img.getContentType(),
                        img.getFileSize(),
                        (img.getImageUrl() != null && !img.getImageUrl().isBlank())
                                ? img.getImageUrl()
                                : "/api/maintenance-requests/" + entity.getId() + "/images/" + img.getId()
                ))
                .toList();
        dto.history = entity.getStatusHistory().stream()
                .map(h -> new HistoryItem(
                        h.getOldStatus() != null ? h.getOldStatus().name() : null,
                        h.getNewStatus().name(),
                        h.getChangedBy(),
                        h.getNote(),
                        h.getChangedAt()
                ))
                .toList();
        dto.createdAt = entity.getCreatedAt();
        dto.updatedAt = entity.getUpdatedAt();
        return dto;
    }

    private static String maskMobile(String mobile) {
        if (mobile == null || mobile.length() < 4) return "******";
        return "******" + mobile.substring(mobile.length() - 4);
    }

    public Long getId() { return id; }
    public String getRequestNo() { return requestNo; }
    public String getCustomerName() { return customerName; }
    public String getMobile() { return mobile; }
    public String getEmail() { return email; }
    public Long getBrandId() { return brandId; }
    public String getBrandName() { return brandName; }
    public Long getModelId() { return modelId; }
    public String getModelName() { return modelName; }
    public Integer getModelYear() { return modelYear; }
    public String getSerialNo() { return serialNo; }
    public String getState() { return state; }
    public String getDistrict() { return district; }
    public String getVillage() { return village; }
    public String getDescription() { return description; }
    public LocalDate getPreferredDate() { return preferredDate; }
    public String getStatus() { return status; }
    public String getStatusLabel() { return statusLabel; }
    public String getPriority() { return priority; }
    public String getAssignedTo() { return assignedTo; }
    public String getAdminNotes() { return adminNotes; }
    public List<ServiceItem> getServices() { return services; }
    public List<ImageItem> getImages() { return images; }
    public List<HistoryItem> getHistory() { return history; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}

