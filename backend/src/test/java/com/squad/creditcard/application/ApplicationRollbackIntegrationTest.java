package com.squad.creditcard.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.squad.creditcard.card.CardDecisionService;
import com.squad.creditcard.card.CardRequest;
import com.squad.creditcard.common.DocumentType;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
class ApplicationRollbackIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private CardApplicationRepository applicationRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @MockitoBean
    private CardDecisionService cardDecisionService;

    @Test
    void unexpectedCardServiceFailureRollsBackCustomerScoreAndApplication() throws Exception {
        String freshPassport = "R9000001";
        long customerCountBefore = customerRepository.count();
        long applicationCountBefore = applicationRepository.count();
        Long creditScoreCountBefore = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM credit_score", Long.class);

        when(cardDecisionService.decide(any(CardRequest.class)))
                .thenThrow(new RuntimeException("Simulated internal downstream failure secret-detail-123"));

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("fullName", "Rollback Applicant");
        payload.put("dateOfBirth", LocalDate.now().minusYears(30).toString());
        payload.put("email", "rollback@example.com");
        payload.put("phone", "9876543210");
        payload.put("employmentType", EmploymentType.SALARIED.name());
        payload.put("employerName", "Rollback Corp");
        payload.put("annualSalaryUsd", new BigDecimal("250000"));
        payload.put("existingCardCount", 0);
        payload.put("documentType", DocumentType.PASSPORT.name());
        payload.put("documentNumber", freshPassport);

        MvcResult result = mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.code").value("INTERNAL_ERROR"))
                .andExpect(jsonPath("$.message").value("Something went wrong. Please try again."))
                .andExpect(jsonPath("$.fieldErrors").isEmpty())
                .andReturn();

        String responseBody = result.getResponse().getContentAsString();
        assertThat(responseBody).doesNotContain(
                "RuntimeException", "Simulated", "secret-detail-123", "rollback@example.com", freshPassport);

        verify(cardDecisionService, times(1)).decide(any(CardRequest.class));

        assertThat(customerRepository.findByDocumentTypeAndDocumentNumber(DocumentType.PASSPORT, freshPassport))
                .isEmpty();
        assertThat(customerRepository.count()).isEqualTo(customerCountBefore);
        assertThat(applicationRepository.count()).isEqualTo(applicationCountBefore);

        Long docScoreCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM credit_score WHERE document_type = ? AND document_number = ?",
                Long.class, DocumentType.PASSPORT.name(), freshPassport);
        assertThat(docScoreCount).isZero();

        Long creditScoreCountAfter = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM credit_score", Long.class);
        assertThat(creditScoreCountAfter).isEqualTo(creditScoreCountBefore);
    }
}
