package com.mamtaengineering.backend.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.List;

public class MaintenanceCreateDto {

    @NotNull(message = "Brand is required")
    private Long brandId;

    @NotNull(message = "Machine model is required")
    private Long modelId;

    @Min(value = 1990, message = "Model year must be 1990 or later")
    @Max(value = 2030, message = "Invalid model year")
    private Integer modelYear;

    @Size(max = 80, message = "Serial/registration number must not exceed 80 characters")
    private String serialNo;

    @NotEmpty(message = "Please select at least one service type")
    private List<Long> serviceTypeIds;

    @NotBlank(message = "Customer name is required")
    @Size(min = 2, max = 120, message = "Customer name must be between 2 and 120 characters")
    private String customerName;

    @NotBlank(message = "Mobile number is required")
    @Pattern(regexp = "^[6-9]\\d{9}$", message = "Mobile number must be a valid 10-digit Indian number")
    private String mobile;

    @Email(message = "Please enter a valid email address")
    @Size(max = 160, message = "Email must not exceed 160 characters")
    private String email;

    @NotBlank(message = "State is required")
    @Size(max = 100)
    private String state;

    @NotBlank(message = "District is required")
    @Size(max = 120)
    private String district;

    @NotBlank(message = "Village/Town is required")
    @Size(max = 150)
    private String village;

    private LocalDate preferredDate;

    @Size(max = 500, message = "Description must not exceed 500 characters")
    private String description;

    // Honeypot field to catch automated spam bots (must remain blank)
    private String website;

    // Simple anti-bot math verification (optional if client provides it)
    private Integer captchaExpected;
    private Integer captchaAnswer;

    public Long getBrandId() { return brandId; }
    public void setBrandId(Long brandId) { this.brandId = brandId; }

    public Long getModelId() { return modelId; }
    public void setModelId(Long modelId) { this.modelId = modelId; }

    public Integer getModelYear() { return modelYear; }
    public void setModelYear(Integer modelYear) { this.modelYear = modelYear; }

    public String getSerialNo() { return serialNo; }
    public void setSerialNo(String serialNo) { this.serialNo = serialNo; }

    public List<Long> getServiceTypeIds() { return serviceTypeIds; }
    public void setServiceTypeIds(List<Long> serviceTypeIds) { this.serviceTypeIds = serviceTypeIds; }

    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }

    public String getMobile() { return mobile; }
    public void setMobile(String mobile) { this.mobile = mobile; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }

    public String getVillage() { return village; }
    public void setVillage(String village) { this.village = village; }

    public LocalDate getPreferredDate() { return preferredDate; }
    public void setPreferredDate(LocalDate preferredDate) { this.preferredDate = preferredDate; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getWebsite() { return website; }
    public void setWebsite(String website) { this.website = website; }

    public Integer getCaptchaExpected() { return captchaExpected; }
    public void setCaptchaExpected(Integer captchaExpected) { this.captchaExpected = captchaExpected; }

    public Integer getCaptchaAnswer() { return captchaAnswer; }
    public void setCaptchaAnswer(Integer captchaAnswer) { this.captchaAnswer = captchaAnswer; }
}

