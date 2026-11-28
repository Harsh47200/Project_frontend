package com.mamtaengineering.backend.repository;

import com.mamtaengineering.backend.entity.RentalRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RentalRequestRepository extends JpaRepository<RentalRequest, Long> {
    List<RentalRequest> findAllByOrderByCreatedAtDesc();
}

