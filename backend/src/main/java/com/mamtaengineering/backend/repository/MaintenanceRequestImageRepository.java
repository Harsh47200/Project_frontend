package com.mamtaengineering.backend.repository;

import com.mamtaengineering.backend.entity.MaintenanceRequestImage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface MaintenanceRequestImageRepository extends JpaRepository<MaintenanceRequestImage, Long> {
    Optional<MaintenanceRequestImage> findByIdAndRequestId(Long id, Long requestId);
}

