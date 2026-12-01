package com.mamtaengineering.backend.repository;

import com.mamtaengineering.backend.entity.MaintenanceStatusHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MaintenanceStatusHistoryRepository extends JpaRepository<MaintenanceStatusHistory, Long> {
    List<MaintenanceStatusHistory> findByRequestIdOrderByChangedAtAsc(Long requestId);
}

