package com.mamtaengineering.backend.repository;

import com.mamtaengineering.backend.entity.MachineModel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MachineModelRepository extends JpaRepository<MachineModel, Long> {

    @Query(value = """
            SELECT m.id, m.brand_id, b.name AS brand_name, m.model_name, m.category, m.is_active
            FROM machine_models m
            JOIN brands b ON b.id = m.brand_id
            WHERE m.brand_id = :brandId AND m.is_active = TRUE
            ORDER BY m.model_name ASC
            """, nativeQuery = true)
    List<Object[]> findActiveModelsByBrandNative(@Param("brandId") Long brandId);

    @Query(value = """
            SELECT m.id, m.brand_id, b.name AS brand_name, m.model_name, m.category, m.is_active
            FROM machine_models m
            JOIN brands b ON b.id = m.brand_id
            WHERE (:brandId IS NULL OR m.brand_id = :brandId)
            ORDER BY b.name ASC, m.model_name ASC
            """, nativeQuery = true)
    List<Object[]> findAllModelsNative(@Param("brandId") Long brandId);

    Optional<MachineModel> findByBrandIdAndModelNameIgnoreCase(Long brandId, String modelName);
}
