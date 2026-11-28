package com.mamtaengineering.backend;

import com.mamtaengineering.backend.repository.RentalRequestRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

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

        mockMvc.perform(get("/api/contact/rent-requests"))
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

