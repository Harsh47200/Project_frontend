package com.mamtaengineering.backend.repository;

import com.mamtaengineering.backend.entity.Brand;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface BrandRepository extends JpaRepository<Brand, Long> {

    @Query(value = "SELECT id, name, created_at FROM brands ORDER BY name ASC", nativeQuery = true)
    List<Brand> findAllBrandsNative();

    Optional<Brand> findByNameIgnoreCase(String name);
}
