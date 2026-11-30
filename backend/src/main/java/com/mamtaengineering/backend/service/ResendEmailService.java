package com.mamtaengineering.backend.service;

import com.mamtaengineering.backend.entity.RentalRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.util.HtmlUtils;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ResendEmailService {

    private static final Logger log = LoggerFactory.getLogger(ResendEmailService.class);
    private static final String RESEND_EMAILS_URL = "https://api.resend.com/emails";

    private final RestClient restClient;

    @Value("${resend.api-key:}")
    private String apiKey;

    @Value("${resend.from:Mamta Engineering Works <onboarding@resend.dev>}")
    private String fromEmail;

    @Value("${resend.notify-to:}")
    private String notifyTo;

    public ResendEmailService(RestClient.Builder restClientBuilder) {
        this.restClient = restClientBuilder.build();
    }

    /**
     * Sends the rental inquiry details to the owner via Resend.
     * Includes both plain-text and HTML bodies and uses reply_to for inbox deliverability.
     */
    public boolean sendRentalInquiryEmail(RentalRequest request) {
        if (apiKey == null || apiKey.isBlank() || notifyTo == null || notifyTo.isBlank()) {
            log.warn("Resend email not configured (missing RESEND_API_KEY or RESEND_NOTIFY_TO); skipping email for request #{}.",
                    request.getId());
            return false;
        }

        String subject = String.format("New Equipment Rental Inquiry #%d - %s (%s)",
                request.getId(), request.getEquipmentType(), request.getName());

        String textBody = buildPlainTextBody(request);
        String htmlBody = buildHtmlBody(request);

        Map<String, Object> payload = new LinkedHashMap<>();
        String sanitizedFrom = sanitizeFromAddress(fromEmail);
        payload.put("from", sanitizedFrom);
        payload.put("to", List.of(notifyTo.trim()));
        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            payload.put("reply_to", request.getEmail().trim());
        }
        payload.put("subject", subject);
        payload.put("text", textBody);
        payload.put("html", htmlBody);

        try {
            restClient.post()
                    .uri(RESEND_EMAILS_URL)
                    .header("Authorization", "Bearer " + apiKey.trim())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .toBodilessEntity();

            log.info("Resend inquiry email sent for request #{} to {}.", request.getId(), notifyTo);
            return true;
        } catch (RestClientResponseException ex) {
            log.error("Resend API error for request #{} (status {}, from='{}'): {}",
                    request.getId(), ex.getStatusCode(), sanitizedFrom, ex.getResponseBodyAsString());
            return false;
        } catch (Exception ex) {
            log.error("Failed to send Resend inquiry email for request #{}: {}", request.getId(), ex.getMessage());
            return false;
        }
    }

    private String sanitizeFromAddress(String rawFrom) {
        String defaultFrom = "Mamta Engineering Works <onboarding@resend.dev>";
        if (rawFrom == null) {
            return defaultFrom;
        }
        String cleaned = rawFrom.trim();
        if ((cleaned.startsWith("\"") && cleaned.endsWith("\""))
                || (cleaned.startsWith("'") && cleaned.endsWith("'"))) {
            cleaned = cleaned.substring(1, cleaned.length() - 1).trim();
        }
        if (cleaned.isBlank() || cleaned.contains("yourdomain.com") || cleaned.contains("example.com")) {
            return defaultFrom;
        }
        boolean isPlainEmail = cleaned.matches("^[^<>@\\s]+@[^<>@\\s]+\\.[^<>@\\s]+$");
        boolean isNamedEmail = cleaned.matches("^[^<>]+<[^<>@\\s]+@[^<>@\\s]+\\.[^<>@\\s]+>$");
        if (!isPlainEmail && !isNamedEmail) {
            return defaultFrom;
        }
        return cleaned;
    }

    private String buildPlainTextBody(RentalRequest request) {
        return """
                New Equipment Rental Inquiry (#%d)

                Customer Details:
                - Name: %s
                - Mobile: %s
                - Email: %s

                Rental Details:
                - Equipment: %s
                - Duration: %s
                - Estimated Rate: Rs. %d
                - Location: %s, %s, %s

                You can reply directly to this email to contact the customer.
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
                request.getState()
        );
    }

    private String buildHtmlBody(RentalRequest request) {
        String name = HtmlUtils.htmlEscape(request.getName());
        String mobile = HtmlUtils.htmlEscape(request.getMobile());
        String email = HtmlUtils.htmlEscape(request.getEmail());
        String equipment = HtmlUtils.htmlEscape(request.getEquipmentType());
        String rentTime = HtmlUtils.htmlEscape(request.getRentTime());
        String location = HtmlUtils.htmlEscape(
                request.getVillage() + ", " + request.getDistrict() + ", " + request.getState()
        );

        return """
                <div style="font-family: Arial, sans-serif; color: #1f2937; max-width: 600px; margin: 0 auto;">
                  <h2 style="color: #111827; border-bottom: 2px solid #f59e0b; padding-bottom: 8px;">
                    New Equipment Rental Inquiry (#%d)
                  </h2>
                  <table style="width: 100%%; border-collapse: collapse; margin-top: 12px;">
                    <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Customer Name</td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">%s</td></tr>
                    <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Mobile</td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">%s</td></tr>
                    <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Email</td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">%s</td></tr>
                    <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Equipment</td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">%s</td></tr>
                    <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Duration</td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">%s</td></tr>
                    <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Estimated Rate</td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">Rs. %d</td></tr>
                    <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Location</td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">%s</td></tr>
                  </table>
                  <p style="margin-top: 16px; font-size: 13px; color: #4b5563;">
                    Reply directly to this email to respond to the customer.
                  </p>
                </div>
                """.formatted(request.getId(), name, mobile, email, equipment, rentTime, request.getRate(), location);
    }
}

