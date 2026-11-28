package com.mamtaengineering.backend.service;

import com.mamtaengineering.backend.entity.RentalRequest;
import com.twilio.Twilio;
import com.twilio.rest.api.v2010.account.Message;
import com.twilio.type.PhoneNumber;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class WhatsAppService {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppService.class);

    @Value("${twilio.account-sid:}")
    private String accountSid;

    @Value("${twilio.auth-token:}")
    private String authToken;

    @Value("${twilio.whatsapp-from:whatsapp:+14155238886}")
    private String whatsappFrom;

    @Value("${whatsapp.notify-to:whatsapp:+917990178938}")
    private String notifyTo;

    private boolean configured = false;

    @PostConstruct
    public void init() {
        if (accountSid != null && !accountSid.isBlank()
                && authToken != null && !authToken.isBlank()
                && !accountSid.startsWith("YOUR_")) {
            Twilio.init(accountSid, authToken);
            configured = true;
            log.info("Twilio WhatsApp client initialized.");
        } else {
            log.warn("Twilio WhatsApp credentials not configured; messages will be logged only.");
        }
    }

    public String formatRentalMessage(RentalRequest request) {
        return """
                *New Equipment Rental Request (#%d)*
                --------------------------------
                *Name:* %s
                *Mobile:* %s
                *Email:* %s
                *Equipment:* %s
                *Duration:* %s
                *Rate:* Rs. %d
                *Location:* %s, %s, %s
                """.formatted(
                request.getId(),
                request.getName(),
                request.getMobile(),
                request.getEmail(),
                request.getEquipmentType(),
                request.getRentTime(),
                request.getRate(),
                request.getVillage(),
                request.getDistrict(),
                request.getState());
    }

    public boolean sendRentalNotification(RentalRequest request) {
        String body = formatRentalMessage(request);
        if (!configured) {
            log.info("WhatsApp notification (dry-run, credentials unset):\n{}", body);
            return false;
        }
        try {
            Message message = Message.creator(
                    new PhoneNumber(notifyTo),
                    new PhoneNumber(whatsappFrom),
                    body).create();
            log.info("WhatsApp message sent with SID: {}", message.getSid());
            return true;
        } catch (Exception ex) {
            log.error("Failed to send WhatsApp notification for request #{}: {}", request.getId(), ex.getMessage());
            return false;
        }
    }
}
