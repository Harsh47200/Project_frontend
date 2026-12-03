package com.mamtaengineering.backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mamtaengineering.backend.config.AdminAuthGuard;
import com.mamtaengineering.backend.entity.User;
import com.mamtaengineering.backend.repository.UserRepository;
import com.mamtaengineering.backend.repository.RentalRequestRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ContactControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private RentalRequestRepository repository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void submitRentRequestSavesToDatabaseAndReturnsSuccess() throws Exception {
        String payload = """
                {
                  "name": "Ramesh Patel",
                  "email": "ramesh@example.com",
                  "mobile": "9876543210",
                  "equipmentType": "JCB",
                  "state": "Gujarat",
                  "district": "Mehsana",
                  "village": "Unjha",
                  "rentTime": "halfday",
                  "rate": 5500
                }
                """;

        mockMvc.perform(post("/api/contact/rent-request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("success"))
                .andExpect(jsonPath("$.id").isNumber());

        assertThat(repository.findAll()).hasSize(1);
        assertThat(repository.findAll().get(0).getEquipmentType()).isEqualTo("JCB");

        // Listing rent requests requires admin authentication
        mockMvc.perform(get("/api/contact/rent-requests"))
                .andExpect(status().isUnauthorized());

        if (userRepository.findByUsernameIgnoreCase("admin").isEmpty()) {
            User admin = new User();
            admin.setUsername("admin");
            admin.setFullName("Test Admin");
            admin.setPasswordHash(AdminAuthGuard.sha256Hex("testpass123"));
            admin.setRole("ADMIN");
            admin.setActive(true);
            userRepository.save(admin);
        }

        MvcResult loginRes = mockMvc.perform(post("/api/admin/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin\",\"password\":\"testpass123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String adminToken = objectMapper.readTree(loginRes.getResponse().getContentAsString())
                .get("token").asText();

        mockMvc.perform(get("/api/admin/rent-requests")
                        .header("X-Admin-Token", adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Ramesh Patel"));
    }

    @Test
    void submitRentRequestRejectsInvalidMobile() throws Exception {
        String payload = """
                {
                  "name": "Test User",
                  "email": "test@example.com",
                  "mobile": "12345",
                  "equipmentType": "JCB",
                  "state": "Gujarat",
                  "district": "Mehsana",
                  "village": "Unjha",
                  "rentTime": "1hour",
                  "rate": 1100
                }
                """;

        mockMvc.perform(post("/api/contact/rent-request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value("error"));
    }
}

