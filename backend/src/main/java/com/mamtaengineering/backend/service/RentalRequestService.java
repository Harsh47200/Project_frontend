package com.mamtaengineering.backend.service;

import com.mamtaengineering.backend.dto.RentRequestDto;
import com.mamtaengineering.backend.entity.RentalRequest;
import com.mamtaengineering.backend.repository.RentalRequestRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class RentalRequestService {

    private final RentalRequestRepository repository;
    private final WhatsAppService whatsAppService;
    private final ResendEmailService resendEmailService;

    public RentalRequestService(
            RentalRequestRepository repository,
            WhatsAppService whatsAppService,
            ResendEmailService resendEmailService) {
        this.repository = repository;
        this.whatsAppService = whatsAppService;
        this.resendEmailService = resendEmailService;
    }

    @Transactional
    public RentalRequest createAndNotify(RentRequestDto dto) {
        RentalRequest entity = new RentalRequest();
        entity.setName(dto.getName().trim());
        entity.setEmail(dto.getEmail().trim());
        entity.setMobile(dto.getMobile().trim());
        entity.setEquipmentType(dto.getEquipmentType().trim());
        entity.setState(dto.getState().trim());
        entity.setDistrict(dto.getDistrict().trim());
        entity.setVillage(dto.getVillage().trim());
        entity.setRentTime(dto.getRentTime().trim());
        entity.setRate(dto.getRate());

        RentalRequest saved = repository.save(entity);
        boolean emailSent = resendEmailService.sendRentalInquiryEmail(saved);
        saved.setEmailSent(emailSent);
        boolean sent = whatsAppService.sendRentalNotification(saved);
        if (sent) {
            saved.setWhatsappSent(true);
            saved = repository.save(saved);
        }
        return saved;
    }

    public List<RentalRequest> getAllRequests() {
        return repository.findAllByOrderByCreatedAtDesc();
    }
}

