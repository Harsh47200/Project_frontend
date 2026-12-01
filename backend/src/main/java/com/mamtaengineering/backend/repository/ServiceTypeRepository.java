package com.mamtaengineering.backend.repository;

import com.mamtaengineering.backend.entity.ServiceType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ServiceTypeRepository extends JpaRepository<ServiceType, Long> {

    @Query(value = """
            SELECT s.id, s.brand_id, b.name AS brand_name, s.name, s.category, s.is_active
            FROM service_types s
            JOIN brands b ON b.id = s.brand_id
            WHERE s.brand_id = :brandId AND s.is_active = TRUE
            ORDER BY s.category ASC, s.name ASC
            """, nativeQuery = true)
    List<Object[]> findActiveServiceTypesByBrandNative(@Param("brandId") Long brandId);

    @Query(value = """
            SELECT s.id, s.brand_id, b.name AS brand_name, s.name, s.category, s.is_active
            FROM service_types s
            JOIN brands b ON b.id = s.brand_id
            WHERE (:brandId IS NULL OR s.brand_id = :brandId)
            ORDER BY b.name ASC, s.category ASC, s.name ASC
            """, nativeQuery = true)
    List<Object[]> findAllServiceTypesNative(@Param("brandId") Long brandId);

    Optional<ServiceType> findByBrandIdAndNameIgnoreCase(Long brandId, String name);
}
