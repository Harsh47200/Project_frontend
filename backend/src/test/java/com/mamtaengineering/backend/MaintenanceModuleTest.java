package com.mamtaengineering.backend;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mamtaengineering.backend.config.AdminAuthGuard;
import com.mamtaengineering.backend.entity.*;
import com.mamtaengineering.backend.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MaintenanceModuleTest {

        @Autowired
        private MockMvc mockMvc;

        @Autowired
        private ObjectMapper objectMapper;

        @Autowired
        private BrandRepository brandRepository;

        @Autowired
        private MachineModelRepository modelRepository;

        @Autowired
        private ServiceTypeRepository serviceTypeRepository;

        @Autowired
        private IndiaStateRepository stateRepository;

        @Autowired
        private IndiaDistrictRepository districtRepository;

        @Autowired
        private UserRepository userRepository;

        @BeforeEach
        void seedTestDb() {
                if (userRepository.count() == 0) {
                        User admin = new User();
                        admin.setUsername("admin");
                        admin.setFullName("Test Admin");
                        admin.setPasswordHash(AdminAuthGuard.sha256Hex("testpass123"));
                        admin.setRole("ADMIN");
                        admin.setActive(true);
                        userRepository.save(admin);
                }
                if (brandRepository.count() == 0) {
                        Brand jcb = brandRepository.save(new Brand("JCB"));
                        Brand hitachi = brandRepository.save(new Brand("Hitachi"));
                        modelRepository.save(new MachineModel(jcb, "3DX", "Backhoe Loader", true));
                        modelRepository.save(new MachineModel(hitachi, "EX200", "Tracked Excavator", true));
                        serviceTypeRepository.save(new ServiceType(jcb, "KPC service", "Hydraulic & Boom", true));
                        serviceTypeRepository.save(
                                        new ServiceType(hitachi, "Track chain replacement", "Undercarriage", true));
                }
                if (stateRepository.count() == 0) {
                        IndiaState gj = stateRepository.save(new IndiaState("Gujarat", "GJ"));
                        districtRepository.save(new IndiaDistrict(gj, "Mehsana"));
                }
        }

        @Test
        void catalogAndLocationsAreSeededAndFilterByBrand() throws Exception {
                MvcResult brandsRes = mockMvc.perform(get("/api/brands"))
                                .andExpect(status().isOk())
                                .andReturn();
                JsonNode brands = objectMapper.readTree(brandsRes.getResponse().getContentAsString());
                assertThat(brands.size()).isGreaterThanOrEqualTo(2);

                long jcbId = brands.get(0).get("id").asLong();
                mockMvc.perform(get("/api/models").param("brandId", String.valueOf(jcbId)))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$[0].modelName").isNotEmpty());

                mockMvc.perform(get("/api/service-types").param("brandId", String.valueOf(jcbId)))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$[0].name").isNotEmpty());

                mockMvc.perform(get("/api/locations/states"))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$[0].name").isNotEmpty());
        }

        @Test
        void submitMaintenanceRequestAndTrackAndUpdateStatus() throws Exception {
                JsonNode brands = objectMapper.readTree(
                                mockMvc.perform(get("/api/brands")).andReturn().getResponse().getContentAsString());
                long jcbId = brands.get(0).get("id").asLong();

                JsonNode models = objectMapper.readTree(
                                mockMvc.perform(get("/api/models").param("brandId", String.valueOf(jcbId)))
                                                .andReturn().getResponse().getContentAsString());
                long modelId = models.get(0).get("id").asLong();

                JsonNode services = objectMapper.readTree(
                                mockMvc.perform(get("/api/service-types").param("brandId", String.valueOf(jcbId)))
                                                .andReturn().getResponse().getContentAsString());
                long serviceId = services.get(0).get("id").asLong();

                String payload = """
                                {
                                  "brandId": %d,
                                  "modelId": %d,
                                  "modelYear": 2022,
                                  "serialNo": "JCB-3DX-991",
                                  "serviceTypeIds": [%d],
                                  "customerName": "Maheshbhai Patel",
                                  "mobile": "9876543210",
                                  "email": "mahesh@example.com",
                                  "state": "Gujarat",
                                  "district": "Mehsana",
                                  "village": "Unjha",
                                  "description": "Hydraulic cylinder oil leak near dipper arm.",
                                  "website": "",
                                  "captchaExpected": 7,
                                  "captchaAnswer": 7
                                }
                                """.formatted(jcbId, modelId, serviceId);

                MockMultipartFile dataPart = new MockMultipartFile(
                                "data", "", MediaType.APPLICATION_JSON_VALUE, payload.getBytes());

                MvcResult createRes = mockMvc.perform(multipart("/api/maintenance-requests").file(dataPart))
                                .andExpect(status().isCreated())
                                .andExpect(jsonPath("$.status").value("success"))
                                .andExpect(jsonPath("$.requestNo").value(org.hamcrest.Matchers.startsWith("MR-")))
                                .andReturn();

                JsonNode createdJson = objectMapper.readTree(createRes.getResponse().getContentAsString());
                String requestNo = createdJson.get("requestNo").asText();
                long requestId = createdJson.get("data").get("id").asLong();

                // Public track endpoint
                mockMvc.perform(get("/api/maintenance-requests/" + requestNo))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.data.requestNo").value(requestNo))
                                .andExpect(jsonPath("$.data.status").value("NEW"));

                // Public track by mobile endpoint
                mockMvc.perform(get("/api/maintenance-requests/by-mobile/9876543210"))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.count").value(1))
                                .andExpect(jsonPath("$.data[0].requestNo").value(requestNo));

                // Admin endpoint requires token
                mockMvc.perform(get("/api/admin/maintenance-requests"))
                                .andExpect(status().isUnauthorized());

                // Authenticate via users table
                MvcResult loginRes = mockMvc.perform(post("/api/admin/auth/login")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"username\":\"admin\",\"password\":\"testpass123\"}"))
                                .andExpect(status().isOk())
                                .andReturn();
                String adminToken = objectMapper.readTree(loginRes.getResponse().getContentAsString())
                                .get("token").asText();

                // Admin status update
                mockMvc.perform(patch("/api/admin/maintenance-requests/" + requestId + "/status")
                                .header("X-Admin-Token", adminToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"status\":\"SCHEDULED\",\"note\":\"Technician assigned for tomorrow\"}"))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.status").value("SCHEDULED"))
                                .andExpect(jsonPath("$.history.length()").value(2));
        }

        @Test
        void rejectsInvalidMobileAndHoneypot() throws Exception {
                String badMobile = """
                                {
                                  "brandId": 1,
                                  "modelId": 1,
                                  "serviceTypeIds": [1],
                                  "customerName": "Test",
                                  "mobile": "12345",
                                  "state": "Gujarat",
                                  "district": "Mehsana",
                                  "village": "Unjha"
                                }
                                """;
                MockMultipartFile dataPart = new MockMultipartFile(
                                "data", "", MediaType.APPLICATION_JSON_VALUE, badMobile.getBytes());
                mockMvc.perform(multipart("/api/maintenance-requests").file(dataPart))
                                .andExpect(status().isBadRequest());

                String honeypotPayload = """
                                {
                                  "brandId": 1,
                                  "modelId": 1,
                                  "serviceTypeIds": [1],
                                  "customerName": "Bot User",
                                  "mobile": "9876543210",
                                  "state": "Gujarat",
                                  "district": "Mehsana",
                                  "village": "Unjha",
                                  "website": "http://spam-bot.example.com"
                                }
                                """;
                MockMultipartFile botPart = new MockMultipartFile(
                                "data", "", MediaType.APPLICATION_JSON_VALUE, honeypotPayload.getBytes());
                mockMvc.perform(multipart("/api/maintenance-requests").file(botPart))
                                .andExpect(status().isBadRequest());
        }
}
