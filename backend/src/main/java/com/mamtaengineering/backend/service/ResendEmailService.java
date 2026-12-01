package com.mamtaengineering.backend.service;

import com.mamtaengineering.backend.dto.EmergencyContactDto;
import com.mamtaengineering.backend.entity.MaintenanceRequest;
import com.mamtaengineering.backend.entity.MaintenanceStatus;
import com.mamtaengineering.backend.entity.RentalRequest;
import com.mamtaengineering.backend.entity.ServiceType;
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
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Service
public class ResendEmailService {

    private static final Logger log = LoggerFactory.getLogger(ResendEmailService.class);
    private static final String RESEND_EMAILS_URL = "https://api.resend.com/emails";

    private final RestClient restClient;
    private final ExecutorService emailExecutor = Executors.newFixedThreadPool(4);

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
        // Strip surrounding quotes
        String cleaned = rawFrom.trim();
        if ((cleaned.startsWith("\"") && cleaned.endsWith("\""))
                || (cleaned.startsWith("'") && cleaned.endsWith("'"))) {
            cleaned = cleaned.substring(1, cleaned.length() - 1).trim();
        }
        // Strip any " (defaults to ...)" or "(..." parenthetical suffix
        cleaned = cleaned.replaceAll("\\s*\\(.*\\)\\s*$", "").trim();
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

    /**
     * Sends emergency support request email to owner.
     */
    public boolean sendEmergencyEmail(EmergencyContactDto dto) {
        if (apiKey == null || apiKey.isBlank() || notifyTo == null || notifyTo.isBlank()) {
            log.warn("Resend email not configured; skipping emergency email.");
            return false;
        }

        String name = dto.getName() != null ? dto.getName().trim() : "Unknown";
        String subject = String.format("\uD83D\uDEA8 Emergency Service Request from %s", name);

        String textBody = buildEmergencyTextBody(dto);
        String htmlBody = buildEmergencyHtmlBody(dto);

        Map<String, Object> payload = new LinkedHashMap<>();
        String sanitizedFrom = sanitizeFromAddress(fromEmail);
        payload.put("from", sanitizedFrom);
        payload.put("to", List.of(notifyTo.trim()));
        if (dto.getEmail() != null && !dto.getEmail().isBlank()) {
            payload.put("reply_to", dto.getEmail().trim());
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

            log.info("Emergency email sent from {} to {}.", name, notifyTo);
            return true;
        } catch (RestClientResponseException ex) {
            log.error("Resend API error for emergency email (status {}, from='{}'): {}",
                    ex.getStatusCode(), sanitizedFrom, ex.getResponseBodyAsString());
            return false;
        } catch (Exception ex) {
            log.error("Failed to send emergency email: {}", ex.getMessage());
            return false;
        }
    }

    private String buildEmergencyTextBody(EmergencyContactDto dto) {
        return """
                🚨 EMERGENCY SERVICE REQUEST

                From: %s
                Email: %s
                Phone: %s

                Emergency Details:
                %s

                Reply directly to this email to respond to the customer.
                """.formatted(
                dto.getName() != null ? dto.getName() : "N/A",
                dto.getEmail() != null ? dto.getEmail() : "N/A",
                dto.getPhoneNumber() != null && !dto.getPhoneNumber().isBlank() ? dto.getPhoneNumber() : "Not provided",
                dto.getDetails() != null && !dto.getDetails().isBlank() ? dto.getDetails() : "No details provided"
        );
    }

    private String buildEmergencyHtmlBody(EmergencyContactDto dto) {
        String name     = HtmlUtils.htmlEscape(dto.getName() != null ? dto.getName() : "N/A");
        String email    = HtmlUtils.htmlEscape(dto.getEmail() != null ? dto.getEmail() : "N/A");
        String phone    = HtmlUtils.htmlEscape(dto.getPhoneNumber() != null && !dto.getPhoneNumber().isBlank()
                ? dto.getPhoneNumber() : "Not provided");
        String details  = HtmlUtils.htmlEscape(dto.getDetails() != null && !dto.getDetails().isBlank()
                ? dto.getDetails() : "No details provided");

        return """
                <div style="font-family: Arial, sans-serif; color: #1f2937; max-width: 600px; margin: 0 auto;">
                  <h2 style="color: #dc2626; border-bottom: 2px solid #dc2626; padding-bottom: 8px;">
                    🚨 Emergency Service Request
                  </h2>
                  <table style="width: 100%%; border-collapse: collapse; margin-top: 12px;">
                    <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Name</td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">%s</td></tr>
                    <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Email</td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">%s</td></tr>
                    <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Phone</td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">%s</td></tr>
                    <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #e5e7eb; vertical-align: top;">Details</td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb; white-space: pre-wrap;">%s</td></tr>
                  </table>
                  <p style="margin-top: 16px; font-size: 13px; color: #4b5563;">
                    Reply directly to this email to respond to the customer.
                  </p>
                </div>
                """.formatted(name, email, phone, details);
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

    /**
     * Sends alert email to admin/service team on new maintenance request.
     */
    public boolean sendMaintenanceAdminAlert(MaintenanceRequest req) {
        if (notifyTo == null || notifyTo.isBlank()) {
            log.warn("RESEND_NOTIFY_TO missing; skipping maintenance admin alert for {}.", req.getRequestNo());
            return false;
        }
        String servicesList = req.getServiceTypes().stream()
                .map(ServiceType::getName)
                .collect(java.util.stream.Collectors.joining(", "));

        String subject = String.format("New Maintenance Request %s - %s %s (%s)",
                req.getRequestNo(), req.getBrand().getName(), req.getModel().getModelName(), req.getCustomerName());

        String textBody = """
                New Maintenance / Service Request (%s)

                Customer: %s
                Mobile: %s
                Email: %s
                Machine: %s %s (Year: %s, Serial: %s)
                Services: %s
                Location: %s, %s, %s
                Preferred Date: %s
                Description: %s
                """.formatted(
                req.getRequestNo(),
                req.getCustomerName(),
                req.getMobile(),
                req.getEmail() != null ? req.getEmail() : "N/A",
                req.getBrand().getName(),
                req.getModel().getModelName(),
                req.getModelYear() != null ? req.getModelYear() : "N/A",
                req.getSerialNo() != null ? req.getSerialNo() : "N/A",
                servicesList,
                req.getVillage(), req.getDistrict(), req.getState(),
                req.getPreferredDate() != null ? req.getPreferredDate() : "Flexible",
                req.getDescription() != null ? req.getDescription() : "N/A"
        );

        String htmlBody = """
                <div style="font-family: Arial, sans-serif; color: #1f2937; max-width: 620px; margin: 0 auto;">
                  <h2 style="color: #111827; border-bottom: 2px solid #f59e0b; padding-bottom: 8px;">
                    New Maintenance Request (%s)
                  </h2>
                  <table style="width: 100%%; border-collapse: collapse; margin-top: 12px;">
                    <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Customer</td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">%s (%s)</td></tr>
                    <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Machine</td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">%s %s</td></tr>
                    <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Services</td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">%s</td></tr>
                    <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Location</td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">%s, %s, %s</td></tr>
                    <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Preferred Date</td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">%s</td></tr>
                    <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Details</td><td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">%s</td></tr>
                  </table>
                </div>
                """.formatted(
                HtmlUtils.htmlEscape(req.getRequestNo()),
                HtmlUtils.htmlEscape(req.getCustomerName()),
                HtmlUtils.htmlEscape(req.getMobile()),
                HtmlUtils.htmlEscape(req.getBrand().getName()),
                HtmlUtils.htmlEscape(req.getModel().getModelName()),
                HtmlUtils.htmlEscape(servicesList),
                HtmlUtils.htmlEscape(req.getVillage()),
                HtmlUtils.htmlEscape(req.getDistrict()),
                HtmlUtils.htmlEscape(req.getState()),
                HtmlUtils.htmlEscape(req.getPreferredDate() != null ? req.getPreferredDate().toString() : "Flexible"),
                HtmlUtils.htmlEscape(req.getDescription() != null ? req.getDescription() : "N/A")
        );

        CompletableFuture.runAsync(
                () -> dispatchEmail(notifyTo.trim(), req.getEmail(), subject, textBody, htmlBody, "maintenance admin alert " + req.getRequestNo()),
                emailExecutor
        );
        return true;
    }

    /**
     * Sends confirmation email to customer if email address is provided.
     */
    public boolean sendMaintenanceCustomerConfirmation(MaintenanceRequest req) {
        if (req.getEmail() == null || req.getEmail().isBlank()) {
            return false;
        }
        String subject = String.format("Service Request Confirmed: %s - Mamta Engineering Works", req.getRequestNo());
        String textBody = """
                Hello %s,

                Your maintenance/service request has been received.
                Request ID: %s
                Machine: %s %s
                Status: %s

                Our service team will contact you shortly on %s.
                You can track your request anytime using ID %s.
                """.formatted(
                req.getCustomerName(), req.getRequestNo(),
                req.getBrand().getName(), req.getModel().getModelName(),
                req.getStatus().getLabel(), req.getMobile(), req.getRequestNo()
        );
        String htmlBody = """
                <div style="font-family: Arial, sans-serif; color: #1f2937; max-width: 600px; margin: 0 auto;">
                  <h2 style="color: #111827; border-bottom: 2px solid #f59e0b; padding-bottom: 8px;">
                    Service Request Confirmed (%s)
                  </h2>
                  <p>Hello <strong>%s</strong>,</p>
                  <p>Thank you for choosing Mamta Engineering Works. Your service request for <strong>%s %s</strong> has been logged.</p>
                  <p style="background: #fef3c7; padding: 12px; border-radius: 6px; font-weight: bold;">
                    Tracking ID: %s &nbsp;|&nbsp; Current Status: %s
                  </p>
                  <p>Our service engineer will contact you on <strong>%s</strong> shortly.</p>
                </div>
                """.formatted(
                HtmlUtils.htmlEscape(req.getRequestNo()),
                HtmlUtils.htmlEscape(req.getCustomerName()),
                HtmlUtils.htmlEscape(req.getBrand().getName()),
                HtmlUtils.htmlEscape(req.getModel().getModelName()),
                HtmlUtils.htmlEscape(req.getRequestNo()),
                HtmlUtils.htmlEscape(req.getStatus().getLabel()),
                HtmlUtils.htmlEscape(req.getMobile())
        );
        CompletableFuture.runAsync(
                () -> dispatchEmail(req.getEmail().trim(), null, subject, textBody, htmlBody, "customer confirmation " + req.getRequestNo()),
                emailExecutor
        );
        return true;
    }

    /**
     * Notifies customer when maintenance request status changes.
     */
    public boolean sendMaintenanceStatusUpdateEmail(MaintenanceRequest req, MaintenanceStatus oldStatus,
                                                      MaintenanceStatus newStatus, String note) {
        if (req.getEmail() == null || req.getEmail().isBlank()) {
            return false;
        }
        String subject = String.format("Status Update [%s]: %s - Mamta Engineering Works",
                newStatus.getLabel(), req.getRequestNo());
        String textBody = """
                Hello %s,

                Your service request %s status has been updated:
                %s -> %s
                %s
                """.formatted(
                req.getCustomerName(), req.getRequestNo(),
                oldStatus != null ? oldStatus.getLabel() : "New",
                newStatus.getLabel(),
                note != null && !note.isBlank() ? "Note: " + note : ""
        );
        String htmlBody = """
                <div style="font-family: Arial, sans-serif; color: #1f2937; max-width: 600px; margin: 0 auto;">
                  <h2 style="color: #111827; border-bottom: 2px solid #f59e0b; padding-bottom: 8px;">
                    Service Request Status Updated
                  </h2>
                  <p>Hello <strong>%s</strong>,</p>
                  <p>Your request <strong>%s</strong> (%s %s) status changed from <strong>%s</strong> to <strong>%s</strong>.</p>
                  %s
                </div>
                """.formatted(
                HtmlUtils.htmlEscape(req.getCustomerName()),
                HtmlUtils.htmlEscape(req.getRequestNo()),
                HtmlUtils.htmlEscape(req.getBrand().getName()),
                HtmlUtils.htmlEscape(req.getModel().getModelName()),
                HtmlUtils.htmlEscape(oldStatus != null ? oldStatus.getLabel() : "New"),
                HtmlUtils.htmlEscape(newStatus.getLabel()),
                note != null && !note.isBlank() ? "<p><strong>Note:</strong> " + HtmlUtils.htmlEscape(note) + "</p>" : ""
        );
        CompletableFuture.runAsync(
                () -> dispatchEmail(req.getEmail().trim(), null, subject, textBody, htmlBody, "status update " + req.getRequestNo()),
                emailExecutor
        );
        return true;
    }

    private boolean dispatchEmail(String to, String replyTo, String subject,
                                  String textBody, String htmlBody, String contextLabel) {
        if (apiKey == null || apiKey.isBlank()) {
            log.warn("RESEND_API_KEY not configured; skipping {}.", contextLabel);
            return false;
        }
        Map<String, Object> payload = new LinkedHashMap<>();
        String sanitizedFrom = sanitizeFromAddress(fromEmail);
        payload.put("from", sanitizedFrom);
        payload.put("to", List.of(to));
        if (replyTo != null && !replyTo.isBlank()) {
            payload.put("reply_to", replyTo.trim());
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
            log.info("Resend email sent ({}) to {}.", contextLabel, to);
            return true;
        } catch (RestClientResponseException ex) {
            log.error("Resend API error for {} (status {}): {}", contextLabel, ex.getStatusCode(), ex.getResponseBodyAsString());
            return false;
        } catch (Exception ex) {
            log.error("Failed to send Resend email for {}: {}", contextLabel, ex.getMessage());
            return false;
        }
    }
}

