package com.mamtaengineering.backend.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "maintenance_status_history")
public class MaintenanceStatusHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id", nullable = false)
    private MaintenanceRequest request;

    @Enumerated(EnumType.STRING)
    @Column(name = "old_status", length = 30)
    private MaintenanceStatus oldStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "new_status", nullable = false, length = 30)
    private MaintenanceStatus newStatus;

    @Column(name = "changed_by", nullable = false, length = 100)
    private String changedBy = "SYSTEM";

    @Column(length = 500)
    private String note;

    @Column(name = "changed_at", nullable = false, updatable = false)
    private LocalDateTime changedAt = LocalDateTime.now();

    public MaintenanceStatusHistory() {}

    public MaintenanceStatusHistory(MaintenanceRequest request, MaintenanceStatus oldStatus,
                                    MaintenanceStatus newStatus, String changedBy, String note) {
        this.request = request;
        this.oldStatus = oldStatus;
        this.newStatus = newStatus;
        this.changedBy = changedBy;
        this.note = note;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public MaintenanceRequest getRequest() { return request; }
    public void setRequest(MaintenanceRequest request) { this.request = request; }

    public MaintenanceStatus getOldStatus() { return oldStatus; }
    public void setOldStatus(MaintenanceStatus oldStatus) { this.oldStatus = oldStatus; }

    public MaintenanceStatus getNewStatus() { return newStatus; }
    public void setNewStatus(MaintenanceStatus newStatus) { this.newStatus = newStatus; }

    public String getChangedBy() { return changedBy; }
    public void setChangedBy(String changedBy) { this.changedBy = changedBy; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }

    public LocalDateTime getChangedAt() { return changedAt; }
    public void setChangedAt(LocalDateTime changedAt) { this.changedAt = changedAt; }
}

