package com.mamtaengineering.backend.repository;

import com.mamtaengineering.backend.entity.IndiaVillage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface IndiaVillageRepository extends JpaRepository<IndiaVillage, Long> {

    @Query(value = "SELECT id, name, district_id FROM india_villages WHERE district_id = :districtId ORDER BY name ASC", nativeQuery = true)
    List<Object[]> findVillagesByDistrictNative(@Param("districtId") Long districtId);

    Optional<IndiaVillage> findByDistrictIdAndNameIgnoreCase(Long districtId, String name);
}
