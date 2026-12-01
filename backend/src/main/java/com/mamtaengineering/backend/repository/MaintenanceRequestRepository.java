package com.mamtaengineering.backend.repository;

import com.mamtaengineering.backend.entity.MaintenanceRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface MaintenanceRequestRepository
        extends JpaRepository<MaintenanceRequest, Long>, JpaSpecificationExecutor<MaintenanceRequest> {

    Optional<MaintenanceRequest> findByRequestNoIgnoreCaseAndDeletedFalse(String requestNo);

    Optional<MaintenanceRequest> findByIdAndDeletedFalse(Long id);

    List<MaintenanceRequest> findByMobileAndDeletedFalseOrderByCreatedAtDesc(String mobile);

    @Query(value = "SELECT COALESCE(MAX(id), 0) + 1 FROM maintenance_requests", nativeQuery = true)
    long getNextSequenceNumber();

    @Query("SELECT m.status, COUNT(m) FROM MaintenanceRequest m WHERE m.deleted = false GROUP BY m.status")
    List<Object[]> countGroupByStatus();

    @Query("SELECT m.brand.name, COUNT(m) FROM MaintenanceRequest m WHERE m.deleted = false GROUP BY m.brand.name")
    List<Object[]> countGroupByBrand();

    @Query("SELECT m.state, COUNT(m) FROM MaintenanceRequest m WHERE m.deleted = false GROUP BY m.state")
    List<Object[]> countGroupByState();
}

