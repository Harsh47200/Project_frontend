package com.mamtaengineering.backend.controller;

import com.mamtaengineering.backend.service.MaintenanceCatalogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@Tag(name = "Service Catalog & Locations", description = "Dynamic brands, machine models, service types, and India cascading locations")
public class MaintenanceCatalogController {

    private final MaintenanceCatalogService catalogService;

    public MaintenanceCatalogController(MaintenanceCatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping("/brands")
    @Operation(summary = "List active equipment brands")
    public List<Map<String, Object>> getBrands() {
        return catalogService.getActiveBrands();
    }

    @GetMapping("/models")
    @Operation(summary = "List active machine models filtered by brandId")
    public List<Map<String, Object>> getModels(@RequestParam Long brandId) {
        return catalogService.getActiveModelsByBrand(brandId);
    }

    @GetMapping("/service-types")
    @Operation(summary = "List active service types filtered by brandId")
    public List<Map<String, Object>> getServiceTypes(@RequestParam Long brandId) {
        return catalogService.getActiveServiceTypesByBrand(brandId);
    }

    @GetMapping("/locations/states")
    @Operation(summary = "List Indian states")
    public List<Map<String, Object>> getStates() {
        return catalogService.getStates();
    }

    @GetMapping("/locations/districts")
    @Operation(summary = "List districts for a given stateId")
    public List<Map<String, Object>> getDistricts(@RequestParam Long stateId) {
        return catalogService.getDistricts(stateId);
    }

    @GetMapping("/locations/villages")
    @Operation(summary = "List towns/villages for a given districtId")
    public List<Map<String, Object>> getVillages(@RequestParam Long districtId) {
        return catalogService.getVillages(districtId);
    }
}

