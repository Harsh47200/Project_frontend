package com.mamtaengineering.backend.dto;

import com.mamtaengineering.backend.entity.MaintenancePriority;
import com.mamtaengineering.backend.entity.MaintenanceStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class AdminMaintenanceDtos {

    public record BrandDto(
            @NotBlank(message = "Brand name is required")
            @Size(max = 100)
            String name
    ) {}

    public record ModelDto(
            @NotNull(message = "Brand ID is required")
            Long brandId,
            @NotBlank(message = "Model name is required")
            @Size(max = 120)
            String modelName,
            @NotBlank(message = "Category is required")
            @Size(max = 80)
            String category,
            Boolean active
    ) {}

    public record ServiceTypeDto(
            @NotNull(message = "Brand ID is required")
            Long brandId,
            @NotBlank(message = "Service name is required")
            @Size(max = 150)
            String name,
            @NotBlank(message = "Category is required")
            @Size(max = 80)
            String category,
            Boolean active
    ) {}

    public record StatusUpdateDto(
            @NotNull(message = "Status is required")
            MaintenanceStatus status,
            @Size(max = 500)
            String note,
            @Size(max = 100)
            String changedBy
    ) {}

    public record AssignDto(
            @NotBlank(message = "Technician name is required")
            @Size(max = 120)
            String assignedTo,
            MaintenancePriority priority,
            @Size(max = 500)
            String note
    ) {}

    public record NotesDto(
            @Size(max = 1000)
            String adminNotes
    ) {}
}

