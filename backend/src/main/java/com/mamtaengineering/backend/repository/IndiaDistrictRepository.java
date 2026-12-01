package com.mamtaengineering.backend.repository;

import com.mamtaengineering.backend.entity.IndiaDistrict;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface IndiaDistrictRepository extends JpaRepository<IndiaDistrict, Long> {

    @Query(value = "SELECT id, name, state_id FROM india_districts WHERE state_id = :stateId ORDER BY name ASC", nativeQuery = true)
    List<Object[]> findDistrictsByStateNative(@Param("stateId") Long stateId);

    Optional<IndiaDistrict> findByStateIdAndNameIgnoreCase(Long stateId, String name);
}
