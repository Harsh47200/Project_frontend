package com.mamtaengineering.backend.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;

@Service
public class CloudinaryService {

    private static final Logger log = LoggerFactory.getLogger(CloudinaryService.class);

    private final RestClient restClient;

    @Value("${cloudinary.cloud-name:}")
    private String cloudName;

    @Value("${cloudinary.api-key:}")
    private String apiKey;

    @Value("${cloudinary.api-secret:}")
    private String apiSecret;

    @Value("${cloudinary.folder:IMAGES_JCB_HITACHI}")
    private String folder;

    public CloudinaryService(RestClient.Builder restClientBuilder) {
        this.restClient = restClientBuilder.build();
    }

    public boolean isConfigured() {
        return cloudName != null && !cloudName.isBlank()
                && apiKey != null && !apiKey.isBlank()
                && apiSecret != null && !apiSecret.isBlank();
    }

    public record UploadResult(String secureUrl, String publicId) {}

    @SuppressWarnings("unchecked")
    public UploadResult uploadImage(MultipartFile file) {
        if (!isConfigured()) {
            return null;
        }
        try {
            long timestamp = Instant.now().getEpochSecond();
            String cleanFolder = (folder != null && !folder.isBlank()) ? folder.trim() : "IMAGES_JCB_HITACHI";
            String paramsToSign = "folder=" + cleanFolder + "&timestamp=" + timestamp + apiSecret.trim();
            String signature = sha1Hex(paramsToSign);

            String mime = file.getContentType() != null ? file.getContentType() : "image/jpeg";
            String dataUri = "data:" + mime + ";base64," + Base64.getEncoder().encodeToString(file.getBytes());

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("file", dataUri);
            body.add("api_key", apiKey.trim());
            body.add("timestamp", String.valueOf(timestamp));
            body.add("folder", cleanFolder);
            body.add("signature", signature);

            String url = "https://api.cloudinary.com/v1_1/" + cloudName.trim() + "/image/upload";
            Map<String, Object> response = restClient.post()
                    .uri(url)
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(body)
                    .retrieve()
                    .body(Map.class);

            if (response != null && response.get("secure_url") != null) {
                String secureUrl = response.get("secure_url").toString();
                String publicId = response.get("public_id") != null ? response.get("public_id").toString() : null;
                log.info("Uploaded image to Cloudinary folder {}: {}", cleanFolder, publicId);
                return new UploadResult(secureUrl, publicId);
            }
        } catch (Exception ex) {
            log.error("Cloudinary upload failed, falling back to DB storage: {}", ex.getMessage());
        }
        return null;
    }

    private String sha1Hex(String input) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-1");
        byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder(digest.length * 2);
        for (byte b : digest) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }
}

