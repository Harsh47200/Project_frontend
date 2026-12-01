package com.mamtaengineering.backend.repository;

import com.mamtaengineering.backend.entity.IndiaState;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface IndiaStateRepository extends JpaRepository<IndiaState, Long> {

    @Query(value = "SELECT id, name, code FROM india_states ORDER BY name ASC", nativeQuery = true)
    List<Object[]> findAllStatesNative();

    Optional<IndiaState> findByNameIgnoreCase(String name);
}
