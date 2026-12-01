package com.mamtaengineering.backend.service;

import com.mamtaengineering.backend.dto.AdminMaintenanceDtos.*;
import com.mamtaengineering.backend.entity.*;
import com.mamtaengineering.backend.repository.*;
import com.mamtaengineering.backend.util.InputSanitizer;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class MaintenanceCatalogService {

    private final BrandRepository brandRepository;
    private final MachineModelRepository modelRepository;
    private final ServiceTypeRepository serviceTypeRepository;
    private final IndiaStateRepository stateRepository;
    private final IndiaDistrictRepository districtRepository;
    private final IndiaVillageRepository villageRepository;

    public MaintenanceCatalogService(
            BrandRepository brandRepository,
            MachineModelRepository modelRepository,
            ServiceTypeRepository serviceTypeRepository,
            IndiaStateRepository stateRepository,
            IndiaDistrictRepository districtRepository,
            IndiaVillageRepository villageRepository
    ) {
        this.brandRepository = brandRepository;
        this.modelRepository = modelRepository;
        this.serviceTypeRepository = serviceTypeRepository;
        this.stateRepository = stateRepository;
        this.districtRepository = districtRepository;
        this.villageRepository = villageRepository;
    }

    // --- Public catalog queries (Native SQL) ---

    public List<Map<String, Object>> getActiveBrands() {
        return brandRepository.findAllBrandsNative().stream()
                .map(this::toBrandMap)
                .toList();
    }

    public List<Map<String, Object>> getActiveModelsByBrand(Long brandId) {
        return modelRepository.findActiveModelsByBrandNative(brandId).stream()
                .map(this::rowToModelMap)
                .toList();
    }

    public List<Map<String, Object>> getActiveServiceTypesByBrand(Long brandId) {
        return serviceTypeRepository.findActiveServiceTypesByBrandNative(brandId).stream()
                .map(this::rowToServiceTypeMap)
                .toList();
    }

    // --- Public location queries (Native SQL) ---

    public List<Map<String, Object>> getStates() {
        return stateRepository.findAllStatesNative().stream()
                .map(row -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", ((Number) row[0]).longValue());
                    m.put("name", row[1]);
                    if (row[2] != null) m.put("code", row[2]);
                    return m;
                })
                .toList();
    }

    public List<Map<String, Object>> getDistricts(Long stateId) {
        return districtRepository.findDistrictsByStateNative(stateId).stream()
                .map(row -> Map.<String, Object>of(
                        "id", ((Number) row[0]).longValue(),
                        "name", row[1],
                        "stateId", ((Number) row[2]).longValue()
                ))
                .toList();
    }

    public List<Map<String, Object>> getVillages(Long districtId) {
        return villageRepository.findVillagesByDistrictNative(districtId).stream()
                .map(row -> Map.<String, Object>of(
                        "id", ((Number) row[0]).longValue(),
                        "name", row[1],
                        "districtId", ((Number) row[2]).longValue()
                ))
                .toList();
    }

    // --- Admin catalog CRUD ---

    public List<Map<String, Object>> getAllBrands() {
        return brandRepository.findAllBrandsNative().stream().map(this::toBrandMap).toList();
    }

    @Transactional
    public Map<String, Object> createBrand(BrandDto dto) {
        String name = InputSanitizer.clean(dto.name());
        if (brandRepository.findByNameIgnoreCase(name).isPresent()) {
            throw new IllegalArgumentException("Brand '" + name + "' already exists");
        }
        Brand saved = brandRepository.save(new Brand(name));
        return toBrandMap(saved);
    }

    @Transactional
    public Map<String, Object> updateBrand(Long id, BrandDto dto) {
        Brand brand = brandRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Brand not found"));
        brand.setName(InputSanitizer.clean(dto.name()));
        return toBrandMap(brandRepository.save(brand));
    }

    public List<Map<String, Object>> getAllModels(Long brandId) {
        return modelRepository.findAllModelsNative(brandId).stream()
                .map(this::rowToModelMap)
                .toList();
    }

    @Transactional
    public Map<String, Object> createModel(ModelDto dto) {
        Brand brand = brandRepository.findById(dto.brandId())
                .orElseThrow(() -> new IllegalArgumentException("Invalid brandId"));
        String modelName = InputSanitizer.clean(dto.modelName());
        if (modelRepository.findByBrandIdAndModelNameIgnoreCase(brand.getId(), modelName).isPresent()) {
            throw new IllegalArgumentException("Model '" + modelName + "' already exists for " + brand.getName());
        }
        MachineModel saved = modelRepository.save(new MachineModel(
                brand, modelName, InputSanitizer.clean(dto.category()), dto.active() == null || dto.active()
        ));
        return toModelMap(saved);
    }

    @Transactional
    public Map<String, Object> updateModel(Long id, ModelDto dto) {
        MachineModel model = modelRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Model not found"));
        Brand brand = brandRepository.findById(dto.brandId())
                .orElseThrow(() -> new IllegalArgumentException("Invalid brandId"));
        model.setBrand(brand);
        model.setModelName(InputSanitizer.clean(dto.modelName()));
        model.setCategory(InputSanitizer.clean(dto.category()));
        if (dto.active() != null) model.setActive(dto.active());
        return toModelMap(modelRepository.save(model));
    }

    @Transactional
    public Map<String, Object> toggleModel(Long id) {
        MachineModel model = modelRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Model not found"));
        model.setActive(!model.isActive());
        return toModelMap(modelRepository.save(model));
    }

    public List<Map<String, Object>> getAllServiceTypes(Long brandId) {
        return serviceTypeRepository.findAllServiceTypesNative(brandId).stream()
                .map(this::rowToServiceTypeMap)
                .toList();
    }

    @Transactional
    public Map<String, Object> createServiceType(ServiceTypeDto dto) {
        Brand brand = brandRepository.findById(dto.brandId())
                .orElseThrow(() -> new IllegalArgumentException("Invalid brandId"));
        String name = InputSanitizer.clean(dto.name());
        if (serviceTypeRepository.findByBrandIdAndNameIgnoreCase(brand.getId(), name).isPresent()) {
            throw new IllegalArgumentException("Service '" + name + "' already exists for " + brand.getName());
        }
        ServiceType saved = serviceTypeRepository.save(new ServiceType(
                brand, name, InputSanitizer.clean(dto.category()), dto.active() == null || dto.active()
        ));
        return toServiceTypeMap(saved);
    }

    @Transactional
    public Map<String, Object> updateServiceType(Long id, ServiceTypeDto dto) {
        ServiceType serviceType = serviceTypeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Service type not found"));
        Brand brand = brandRepository.findById(dto.brandId())
                .orElseThrow(() -> new IllegalArgumentException("Invalid brandId"));
        serviceType.setBrand(brand);
        serviceType.setName(InputSanitizer.clean(dto.name()));
        serviceType.setCategory(InputSanitizer.clean(dto.category()));
        if (dto.active() != null) serviceType.setActive(dto.active());
        return toServiceTypeMap(serviceTypeRepository.save(serviceType));
    }

    @Transactional
    public Map<String, Object> toggleServiceType(Long id) {
        ServiceType serviceType = serviceTypeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Service type not found"));
        serviceType.setActive(!serviceType.isActive());
        return toServiceTypeMap(serviceTypeRepository.save(serviceType));
    }

    private Map<String, Object> toBrandMap(Brand b) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", b.getId());
        m.put("name", b.getName());
        return m;
    }

    private Map<String, Object> rowToModelMap(Object[] row) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", ((Number) row[0]).longValue());
        m.put("brandId", ((Number) row[1]).longValue());
        m.put("brandName", row[2]);
        m.put("modelName", row[3]);
        m.put("category", row[4]);
        m.put("active", row[5]);
        return m;
    }

    private Map<String, Object> rowToServiceTypeMap(Object[] row) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", ((Number) row[0]).longValue());
        m.put("brandId", ((Number) row[1]).longValue());
        m.put("brandName", row[2]);
        m.put("name", row[3]);
        m.put("category", row[4]);
        m.put("active", row[5]);
        return m;
    }

    private Map<String, Object> toModelMap(MachineModel mm) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", mm.getId());
        m.put("brandId", mm.getBrand().getId());
        m.put("brandName", mm.getBrand().getName());
        m.put("modelName", mm.getModelName());
        m.put("category", mm.getCategory());
        m.put("active", mm.isActive());
        return m;
    }

    private Map<String, Object> toServiceTypeMap(ServiceType st) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", st.getId());
        m.put("brandId", st.getBrand().getId());
        m.put("brandName", st.getBrand().getName());
        m.put("name", st.getName());
        m.put("category", st.getCategory());
        m.put("active", st.isActive());
        return m;
    }
}
