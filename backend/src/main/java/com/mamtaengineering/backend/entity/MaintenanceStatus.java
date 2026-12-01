package com.mamtaengineering.backend.entity;

public enum MaintenanceStatus {
    NEW("New"),
    CONTACTED("Contacted"),
    SCHEDULED("Scheduled"),
    IN_PROGRESS("In Progress"),
    COMPLETED("Completed"),
    CANCELLED("Cancelled");

    private final String label;

    MaintenanceStatus(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}

