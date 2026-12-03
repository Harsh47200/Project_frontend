package com.mamtaengineering.backend.service;

import com.mamtaengineering.backend.dto.AdminMaintenanceDtos.*;
import com.mamtaengineering.backend.dto.MaintenanceCreateDto;
import com.mamtaengineering.backend.dto.MaintenanceResponseDto;
import com.mamtaengineering.backend.entity.*;
import com.mamtaengineering.backend.repository.*;
import com.mamtaengineering.backend.util.InputSanitizer;
import jakarta.persistence.criteria.Predicate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Year;
import java.util.*;

@Service
public class MaintenanceRequestService {

    private static final Logger log = LoggerFactory.getLogger(MaintenanceRequestService.class);
    private static final int MAX_IMAGES = 3;
    private static final long MAX_IMAGE_BYTES = 5L * 1024 * 1024;
    private static final Set<String> ALLOWED_MIME_TYPES = Set.of("image/jpeg", "image/jpg", "image/png", "image/webp");

    private final MaintenanceRequestRepository requestRepository;
    private final MaintenanceRequestImageRepository imageRepository;
    private final BrandRepository brandRepository;
    private final MachineModelRepository modelRepository;
    private final ServiceTypeRepository serviceTypeRepository;
    private final ResendEmailService emailService;
    private final CloudinaryService cloudinaryService;

    public MaintenanceRequestService(
            MaintenanceRequestRepository requestRepository,
            MaintenanceRequestImageRepository imageRepository,
            BrandRepository brandRepository,
            MachineModelRepository modelRepository,
            ServiceTypeRepository serviceTypeRepository,
            ResendEmailService emailService,
            CloudinaryService cloudinaryService
    ) {
        this.requestRepository = requestRepository;
        this.imageRepository = imageRepository;
        this.brandRepository = brandRepository;
        this.modelRepository = modelRepository;
        this.serviceTypeRepository = serviceTypeRepository;
        this.emailService = emailService;
        this.cloudinaryService = cloudinaryService;
    }

    @Transactional
    public MaintenanceResponseDto createRequest(MaintenanceCreateDto dto, List<MultipartFile> images) {
        // Honeypot check
        if (dto.getWebsite() != null && !dto.getWebsite().isBlank()) {
            log.warn("Honeypot triggered on maintenance request submission.");
            throw new IllegalArgumentException("Invalid submission detected.");
        }

        // Anti-bot math captcha check (when expected answer is provided)
        if (dto.getCaptchaExpected() != null) {
            if (dto.getCaptchaAnswer() == null || !dto.getCaptchaExpected().equals(dto.getCaptchaAnswer())) {
                throw new IllegalArgumentException("Incorrect verification answer. Please try again.");
            }
        }

        Brand brand = brandRepository.findById(dto.getBrandId())
                .orElseThrow(() -> new IllegalArgumentException("Selected brand is invalid."));

        MachineModel model = modelRepository.findById(dto.getModelId())
                .filter(m -> m.isActive() && m.getBrand().getId().equals(brand.getId()))
                .orElseThrow(() -> new IllegalArgumentException("Selected machine model does not belong to the chosen brand."));

        List<ServiceType> selectedServices = serviceTypeRepository.findAllById(dto.getServiceTypeIds());
        if (selectedServices.isEmpty() || selectedServices.size() != new HashSet<>(dto.getServiceTypeIds()).size()) {
            throw new IllegalArgumentException("One or more selected service types are invalid.");
        }
        boolean allMatchBrand = selectedServices.stream()
                .allMatch(st -> st.isActive() && st.getBrand().getId().equals(brand.getId()));
        if (!allMatchBrand) {
            throw new IllegalArgumentException("All selected service types must belong to the chosen brand.");
        }

        List<MultipartFile> nonEmptyImages = images == null ? List.of() : images.stream()
                .filter(f -> f != null && !f.isEmpty())
                .toList();
        if (nonEmptyImages.size() > MAX_IMAGES) {
            throw new IllegalArgumentException("Maximum " + MAX_IMAGES + " images are allowed.");
        }

        MaintenanceRequest entity = new MaintenanceRequest();
        entity.setRequestNo(generateNextRequestNo());
        entity.setCustomerName(InputSanitizer.clean(dto.getCustomerName()));
        entity.setMobile(dto.getMobile().trim());
        entity.setEmail(InputSanitizer.cleanOrNull(dto.getEmail()));
        entity.setBrand(brand);
        entity.setModel(model);
        entity.setModelYear(dto.getModelYear());
        entity.setSerialNo(InputSanitizer.cleanOrNull(dto.getSerialNo()));
        entity.setState(InputSanitizer.clean(dto.getState()));
        entity.setDistrict(InputSanitizer.clean(dto.getDistrict()));
        entity.setVillage(InputSanitizer.clean(dto.getVillage()));
        entity.setPreferredDate(dto.getPreferredDate());
        entity.setDescription(InputSanitizer.cleanOrNull(dto.getDescription()));
        entity.setStatus(MaintenanceStatus.NEW);
        entity.setPriority(MaintenancePriority.NORMAL);
        entity.setServiceTypes(new LinkedHashSet<>(selectedServices));

        for (MultipartFile file : nonEmptyImages) {
            validateImageFile(file);
            try {
                MaintenanceRequestImage img = new MaintenanceRequestImage();
                img.setRequest(entity);
                img.setFileName(sanitizeFileName(file.getOriginalFilename()));
                img.setContentType(file.getContentType() != null ? file.getContentType() : "image/jpeg");
                img.setFileSize(file.getSize());

                CloudinaryService.UploadResult uploaded = cloudinaryService.uploadImage(file);
                if (uploaded != null) {
                    img.setImageUrl(uploaded.secureUrl());
                    img.setPublicId(uploaded.publicId());
                    img.setImageData(new byte[0]);
                } else {
                    img.setImageData(file.getBytes());
                }
                entity.getImages().add(img);
            } catch (IOException ex) {
                throw new IllegalArgumentException("Failed to read uploaded image: " + file.getOriginalFilename());
            }
        }

        entity.getStatusHistory().add(new MaintenanceStatusHistory(
                entity, null, MaintenanceStatus.NEW, "CUSTOMER", "Service request submitted"
        ));

        MaintenanceRequest saved = requestRepository.save(entity);
        log.info("Created maintenance request {} for {} ({} {})",
                saved.getRequestNo(), saved.getCustomerName(), brand.getName(), model.getModelName());

        // Notifications (best-effort; never fail submission if email service is down)
        emailService.sendMaintenanceAdminAlert(saved);
        emailService.sendMaintenanceCustomerConfirmation(saved);

        return MaintenanceResponseDto.fromEntity(saved, true);
    }

    @Transactional(readOnly = true)
    public MaintenanceResponseDto trackRequest(String idOrRequestNo) {
        MaintenanceRequest req = findByIdOrRequestNo(idOrRequestNo);
        return MaintenanceResponseDto.fromEntity(req, false);
    }

    @Transactional(readOnly = true)
    public List<MaintenanceResponseDto> trackByMobile(String mobile) {
        String cleanMobile = mobile == null ? "" : mobile.replaceAll("\\D", "");
        if (!cleanMobile.matches("^[6-9]\\d{9}$")) {
            throw new IllegalArgumentException("Please enter a valid 10-digit Indian mobile number.");
        }
        List<MaintenanceRequest> list = requestRepository.findByMobileAndDeletedFalseOrderByCreatedAtDesc(cleanMobile);
        if (list.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No service requests found for this mobile number.");
        }
        return list.stream()
                .map(req -> MaintenanceResponseDto.fromEntity(req, false))
                .toList();
    }

    @Transactional(readOnly = true)
    public MaintenanceRequestImage getImage(Long requestId, Long imageId) {
        return imageRepository.findByIdAndRequestId(imageId, requestId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Image not found"));
    }

    // --- Admin endpoints ---

    @Transactional(readOnly = true)
    public Page<MaintenanceResponseDto> listRequests(
            Long brandId,
            MaintenanceStatus status,
            String state,
            LocalDate fromDate,
            LocalDate toDate,
            String search,
            int page,
            int size
    ) {
        Specification<MaintenanceRequest> spec = buildFilterSpec(brandId, status, state, fromDate, toDate, search);
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        return requestRepository.findAll(spec, pageable)
                .map(req -> MaintenanceResponseDto.fromEntity(req, true));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getStats() {
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (MaintenanceStatus s : MaintenanceStatus.values()) {
            byStatus.put(s.name(), 0L);
        }
        for (Object[] row : requestRepository.countGroupByStatus()) {
            byStatus.put(((MaintenanceStatus) row[0]).name(), (Long) row[1]);
        }

        Map<String, Long> byBrand = new LinkedHashMap<>();
        for (Object[] row : requestRepository.countGroupByBrand()) {
            byBrand.put((String) row[0], (Long) row[1]);
        }

        Map<String, Long> byState = new LinkedHashMap<>();
        for (Object[] row : requestRepository.countGroupByState()) {
            byState.put((String) row[0], (Long) row[1]);
        }

        long total = byStatus.values().stream().mapToLong(Long::longValue).sum();
        return Map.of(
                "total", total,
                "byStatus", byStatus,
                "byBrand", byBrand,
                "byState", byState
        );
    }

    @Transactional
    public MaintenanceResponseDto updateStatus(Long id, StatusUpdateDto dto) {
        MaintenanceRequest req = requestRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Maintenance request not found"));
        MaintenanceStatus oldStatus = req.getStatus();
        MaintenanceStatus newStatus = dto.status();
        String note = InputSanitizer.cleanOrNull(dto.note());
        String changedBy = InputSanitizer.cleanOrNull(dto.changedBy());
        if (changedBy == null) changedBy = "ADMIN";

        req.setStatus(newStatus);
        req.getStatusHistory().add(new MaintenanceStatusHistory(req, oldStatus, newStatus, changedBy, note));
        MaintenanceRequest saved = requestRepository.save(req);

        if (oldStatus != newStatus) {
            emailService.sendMaintenanceStatusUpdateEmail(saved, oldStatus, newStatus, note);
        }
        return MaintenanceResponseDto.fromEntity(saved, true);
    }

    @Transactional
    public MaintenanceResponseDto assignTechnician(Long id, AssignDto dto) {
        MaintenanceRequest req = requestRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Maintenance request not found"));
        String tech = InputSanitizer.clean(dto.assignedTo());
        req.setAssignedTo(tech);
        if (dto.priority() != null) {
            req.setPriority(dto.priority());
        }
        req.getStatusHistory().add(new MaintenanceStatusHistory(
                req, req.getStatus(), req.getStatus(), "ADMIN",
                "Assigned technician: " + tech + (dto.note() != null ? " — " + InputSanitizer.clean(dto.note()) : "")
        ));
        return MaintenanceResponseDto.fromEntity(requestRepository.save(req), true);
    }

    @Transactional
    public MaintenanceResponseDto updateNotes(Long id, NotesDto dto) {
        MaintenanceRequest req = requestRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Maintenance request not found"));
        req.setAdminNotes(InputSanitizer.cleanOrNull(dto.adminNotes()));
        return MaintenanceResponseDto.fromEntity(requestRepository.save(req), true);
    }

    @Transactional
    public void softDelete(Long id) {
        MaintenanceRequest req = requestRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Maintenance request not found"));
        req.setDeleted(true);
        requestRepository.save(req);
    }

    @Transactional(readOnly = true)
    public String exportCsv(Long brandId, MaintenanceStatus status, String state,
                            LocalDate fromDate, LocalDate toDate, String search) {
        Specification<MaintenanceRequest> spec = buildFilterSpec(brandId, status, state, fromDate, toDate, search);
        List<MaintenanceRequest> rows = requestRepository.findAll(spec, Sort.by(Sort.Direction.DESC, "createdAt"));

        StringBuilder sb = new StringBuilder("\uFEFF"); // UTF-8 BOM for Excel
        sb.append("Request ID,Status,Priority,Customer Name,Mobile,Email,Brand,Model,Year,Serial No,Services,State,District,Village,Preferred Date,Assigned To,Created At\n");
        for (MaintenanceRequest r : rows) {
            String services = r.getServiceTypes().stream()
                    .map(ServiceType::getName)
                    .reduce((a, b) -> a + "; " + b)
                    .orElse("");
            sb.append(csvCell(r.getRequestNo())).append(',')
              .append(csvCell(r.getStatus().name())).append(',')
              .append(csvCell(r.getPriority().name())).append(',')
              .append(csvCell(r.getCustomerName())).append(',')
              .append(csvCell(r.getMobile())).append(',')
              .append(csvCell(r.getEmail())).append(',')
              .append(csvCell(r.getBrand().getName())).append(',')
              .append(csvCell(r.getModel().getModelName())).append(',')
              .append(csvCell(r.getModelYear() != null ? r.getModelYear().toString() : "")).append(',')
              .append(csvCell(r.getSerialNo())).append(',')
              .append(csvCell(services)).append(',')
              .append(csvCell(r.getState())).append(',')
              .append(csvCell(r.getDistrict())).append(',')
              .append(csvCell(r.getVillage())).append(',')
              .append(csvCell(r.getPreferredDate() != null ? r.getPreferredDate().toString() : "")).append(',')
              .append(csvCell(r.getAssignedTo())).append(',')
              .append(csvCell(r.getCreatedAt().toString())).append('\n');
        }
        return sb.toString();
    }

    // --- Helpers ---

    private synchronized String generateNextRequestNo() {
        String prefix = "MR-" + Year.now().getValue() + "-";
        long nextNum = requestRepository.getNextSequenceNumber();
        return String.format("%s%06d", prefix, nextNum);
    }

    private MaintenanceRequest findByIdOrRequestNo(String idOrRequestNo) {
        if (idOrRequestNo.matches("^\\d+$")) {
            return requestRepository.findByIdAndDeletedFalse(Long.parseLong(idOrRequestNo))
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Maintenance request not found"));
        }
        return requestRepository.findByRequestNoIgnoreCaseAndDeletedFalse(idOrRequestNo.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Maintenance request not found"));
    }

    private Specification<MaintenanceRequest> buildFilterSpec(
            Long brandId, MaintenanceStatus status, String state,
            LocalDate fromDate, LocalDate toDate, String search
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isFalse(root.get("deleted")));
            if (brandId != null) {
                predicates.add(cb.equal(root.get("brand").get("id"), brandId));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (state != null && !state.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("state")), state.trim().toLowerCase()));
            }
            if (fromDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), fromDate.atStartOfDay()));
            }
            if (toDate != null) {
                predicates.add(cb.lessThan(root.get("createdAt"), toDate.plusDays(1).atStartOfDay()));
            }
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("requestNo")), pattern),
                        cb.like(cb.lower(root.get("customerName")), pattern),
                        cb.like(cb.lower(root.get("mobile")), pattern),
                        cb.like(cb.lower(root.get("village")), pattern),
                        cb.like(cb.lower(root.get("district")), pattern)
                ));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private void validateImageFile(MultipartFile file) {
        if (file.getSize() > MAX_IMAGE_BYTES) {
            throw new IllegalArgumentException("Image '" + file.getOriginalFilename() + "' exceeds 5 MB limit.");
        }
        String ct = file.getContentType();
        if (ct == null || !ALLOWED_MIME_TYPES.contains(ct.toLowerCase())) {
            throw new IllegalArgumentException("Only JPG, PNG, and WEBP images are allowed.");
        }
    }

    private String sanitizeFileName(String original) {
        if (original == null || original.isBlank()) return "upload.jpg";
        return original.replaceAll("[^a-zA-Z0-9._-]", "_");
    }

    private String csvCell(String val) {
        if (val == null) return "\"\"";
        return "\"" + val.replace("\"", "\"\"") + "\"";
    }
}

