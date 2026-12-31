package com.squad.creditcard.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.nullValue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.squad.creditcard.card.CardDecision;
import com.squad.creditcard.card.CardDecisionService;
import com.squad.creditcard.card.CardRequest;
import com.squad.creditcard.card.CardType;
import com.squad.creditcard.card.Decision;
import com.squad.creditcard.common.DocumentType;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ApplicationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private CardApplicationRepository applicationRepository;

    @MockitoBean
    private CardDecisionService cardDecisionService;

    @Test
    void validApplicationReturns201AndPersistsCustomerAndApplication() throws Exception {
        CardDecision stubbedDecision = new CardDecision(
                Decision.APPROVED, CardType.PLATINUM, new BigDecimal("40000"),
                "4111111111110001", "1234");
        when(cardDecisionService.decide(any(CardRequest.class))).thenReturn(stubbedDecision);

        Map<String, Object> payload = validPayload(DocumentType.PASSPORT, "Z1000001");
        payload.put("annualSalaryUsd", new BigDecimal("250000"));
        payload.put("existingCardCount", 0);

        MvcResult result = mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("APPROVED"))
                .andExpect(jsonPath("$.score").value(500))
                .andExpect(jsonPath("$.cardType").value("PLATINUM"))
                .andExpect(jsonPath("$.creditLimitUsd").value(40000))
                .andExpect(jsonPath("$.cardNumber").value("4111111111110001"))
                .andExpect(jsonPath("$.firstTimePin").value("1234"))
                .andReturn();

        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        UUID applicationId = UUID.fromString(body.get("applicationId").asText());

        Customer savedCustomer = customerRepository
                .findByDocumentTypeAndDocumentNumber(DocumentType.PASSPORT, "Z1000001")
                .orElseThrow();
        assertThat(savedCustomer.getFullName()).isEqualTo("Synthetic Applicant");

        CardApplication savedApp = applicationRepository.findById(applicationId).orElseThrow();
        assertThat(savedApp.getId()).isEqualTo(applicationId);
        assertThat(savedApp.getScore()).isEqualTo(500);
        assertThat(savedApp.getStatus()).isEqualTo(Decision.APPROVED);
        assertThat(savedApp.getCustomer().getId()).isEqualTo(savedCustomer.getId());

        ArgumentCaptor<CardRequest> captor = ArgumentCaptor.forClass(CardRequest.class);
        verify(cardDecisionService, times(1)).decide(captor.capture());
        CardRequest captured = captor.getValue();
        assertThat(captured.applicationId()).isEqualTo(applicationId);
        assertThat(captured.documentType()).isEqualTo(DocumentType.PASSPORT);
        assertThat(captured.documentNumber()).isEqualTo("Z1000001");
        assertThat(captured.score()).isEqualTo(500);
    }

    @Test
    void emptyRequestReturns400WithAllRequiredFieldErrors() throws Exception {
        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("fullName")))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("dateOfBirth")))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("email")))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("phone")))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("employmentType")))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("employerName")))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("annualSalaryUsd")))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("existingCardCount")))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("documentType")))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("documentNumber")));

        verifyNoInteractions(cardDecisionService);
    }

    @Test
    void underageApplicantReturns400OnDateOfBirth() throws Exception {
        Map<String, Object> payload = validPayload(DocumentType.PASSPORT, "Z1000003");
        payload.put("dateOfBirth", LocalDate.now().minusYears(17).toString());

        long applicationsBefore = applicationRepository.count();

        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("dateOfBirth")));

        assertThat(applicationRepository.count()).isEqualTo(applicationsBefore);
        verifyNoInteractions(cardDecisionService);
    }

    @Test
    void exactly18YearsOldApplicantIsAccepted() throws Exception {
        when(cardDecisionService.decide(any(CardRequest.class))).thenReturn(
                new CardDecision(Decision.APPROVED, CardType.GOLD, new BigDecimal("20000"),
                        "4111111111110004", "4321"));

        Map<String, Object> payload = validPayload(DocumentType.PASSPORT, "Z1000004");
        payload.put("dateOfBirth", LocalDate.now().minusYears(18).toString());

        long applicationsBefore = applicationRepository.count();

        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        assertThat(applicationRepository.count()).isEqualTo(applicationsBefore + 1);
    }

    @Test
    void invalidDocumentFormatReturns400OnDocumentNumber() throws Exception {
        Map<String, Object> payload = validPayload(DocumentType.PAN, "A1234567");
        long applicationsBefore = applicationRepository.count();

        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("documentNumber")));

        assertThat(applicationRepository.count()).isEqualTo(applicationsBefore);
        verifyNoInteractions(cardDecisionService);
    }

    @Test
    void unknownEnumReturns400MalformedRequestWithoutTechnicalDetails() throws Exception {
        Map<String, Object> payload = validPayload(DocumentType.PASSPORT, "Z1000006");
        payload.put("employmentType", "CONTRACTOR");

        MvcResult result = mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.code").value("MALFORMED_REQUEST"))
                .andExpect(jsonPath("$.fieldErrors").isEmpty())
                .andReturn();

        String responseBody = result.getResponse().getContentAsString();
        assertThat(responseBody).doesNotContain("Exception", "CONTRACTOR", "Enum");
        verifyNoInteractions(cardDecisionService);
    }

    @Test
    void duplicateApprovedApplicationReturns409() throws Exception {
        when(cardDecisionService.decide(any(CardRequest.class))).thenReturn(
                new CardDecision(Decision.APPROVED, CardType.GOLD, new BigDecimal("20000"),
                        "4111111111110007", "5678"));

        Map<String, Object> payload = validPayload(DocumentType.PASSPORT, "Z1000007");
        String json = objectMapper.writeValueAsString(payload);

        long customersBefore = customerRepository.count();
        long appsBefore = applicationRepository.count();

        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.code").value("DUPLICATE_APPLICATION"));

        assertThat(customerRepository.count()).isEqualTo(customersBefore + 1);
        assertThat(applicationRepository.count()).isEqualTo(appsBefore + 1);
        verify(cardDecisionService, times(1)).decide(any(CardRequest.class));
    }

    @Test
    void reapplicationAfterDocumentsRequiredIsAllowedAndReusesStoredScore() throws Exception {
        when(cardDecisionService.decide(any(CardRequest.class))).thenReturn(
                new CardDecision(Decision.DOCUMENTS_REQUIRED, null, null, null, null));

        Map<String, Object> firstPayload = validPayload(DocumentType.PASSPORT, "Z1000008");
        firstPayload.put("annualSalaryUsd", new BigDecimal("100000"));
        firstPayload.put("existingCardCount", 0);

        long customersBefore = customerRepository.count();
        long appsBefore = applicationRepository.count();

        MvcResult firstResult = mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(firstPayload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("DOCUMENTS_REQUIRED"))
                .andExpect(jsonPath("$.score").value(150))
                .andExpect(jsonPath("$.cardType").value(nullValue()))
                .andExpect(jsonPath("$.creditLimitUsd").value(nullValue()))
                .andExpect(jsonPath("$.cardNumber").value(nullValue()))
                .andExpect(jsonPath("$.firstTimePin").value(nullValue()))
                .andReturn();

        Map<String, Object> secondPayload = validPayload(DocumentType.PASSPORT, "Z1000008");
        secondPayload.put("fullName", "Updated Applicant");
        secondPayload.put("email", "updated@example.com");
        secondPayload.put("phone", "+15551234567");
        secondPayload.put("annualSalaryUsd", new BigDecimal("300000"));
        secondPayload.put("existingCardCount", 0);

        MvcResult secondResult = mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(secondPayload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("DOCUMENTS_REQUIRED"))
                .andExpect(jsonPath("$.score").value(150))
                .andExpect(jsonPath("$.cardType").value(nullValue()))
                .andExpect(jsonPath("$.creditLimitUsd").value(nullValue()))
                .andExpect(jsonPath("$.cardNumber").value(nullValue()))
                .andExpect(jsonPath("$.firstTimePin").value(nullValue()))
                .andReturn();

        UUID firstId = UUID.fromString(objectMapper.readTree(firstResult.getResponse().getContentAsString())
                .get("applicationId").asText());
        UUID secondId = UUID.fromString(objectMapper.readTree(secondResult.getResponse().getContentAsString())
                .get("applicationId").asText());

        assertThat(firstId).isNotEqualTo(secondId);
        assertThat(customerRepository.count()).isEqualTo(customersBefore + 1);
        assertThat(applicationRepository.count()).isEqualTo(appsBefore + 2);

        Customer updatedCustomer = customerRepository
                .findByDocumentTypeAndDocumentNumber(DocumentType.PASSPORT, "Z1000008")
                .orElseThrow();
        assertThat(updatedCustomer.getFullName()).isEqualTo("Updated Applicant");
        assertThat(updatedCustomer.getEmail()).isEqualTo("updated@example.com");
        assertThat(updatedCustomer.getPhone()).isEqualTo("+15551234567");
    }

    @Test
    void rejectedApplicationReturns201WithNullCardFieldsAndAllowsReapplication() throws Exception {
        when(cardDecisionService.decide(any(CardRequest.class))).thenReturn(
                new CardDecision(Decision.REJECTED, null, null, null, null));

        Map<String, Object> payload = validPayload(DocumentType.PASSPORT, "Z1000009");
        String json = objectMapper.writeValueAsString(payload);

        MvcResult firstResult = mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("REJECTED"))
                .andExpect(jsonPath("$.cardType").value(nullValue()))
                .andExpect(jsonPath("$.creditLimitUsd").value(nullValue()))
                .andExpect(jsonPath("$.cardNumber").value(nullValue()))
                .andExpect(jsonPath("$.firstTimePin").value(nullValue()))
                .andReturn();

        UUID firstId = UUID.fromString(objectMapper.readTree(firstResult.getResponse().getContentAsString())
                .get("applicationId").asText());
        CardApplication savedApp = applicationRepository.findById(firstId).orElseThrow();
        assertThat(savedApp.getStatus()).isEqualTo(Decision.REJECTED);

        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("REJECTED"));
    }

    @Test
    void documentNumberIsNormalizedAndDuplicateCheckMatchesNormalizedValue() throws Exception {
        when(cardDecisionService.decide(any(CardRequest.class))).thenReturn(
                new CardDecision(Decision.APPROVED, CardType.PLATINUM, new BigDecimal("40000"),
                        "4111111111110010", "9012"));

        Map<String, Object> firstPayload = validPayload(DocumentType.PAN, "  abcde9876z  ");

        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(firstPayload)))
                .andExpect(status().isCreated());

        assertThat(customerRepository.findByDocumentTypeAndDocumentNumber(DocumentType.PAN, "ABCDE9876Z"))
                .isPresent();

        ArgumentCaptor<CardRequest> captor = ArgumentCaptor.forClass(CardRequest.class);
        verify(cardDecisionService, times(1)).decide(captor.capture());
        assertThat(captor.getValue().documentNumber()).isEqualTo("ABCDE9876Z");

        Map<String, Object> secondPayload = validPayload(DocumentType.PAN, "ABCDE9876Z");
        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(secondPayload)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_APPLICATION"));
    }

    @Test
    void fractionalExistingCardCountReturns400ValidationFailed() throws Exception {
        Map<String, Object> payload = validPayload(DocumentType.PASSPORT, "Z1000011");
        payload.put("existingCardCount", 1.5);

        long applicationsBefore = applicationRepository.count();

        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("existingCardCount")));

        assertThat(applicationRepository.count()).isEqualTo(applicationsBefore);
        verifyNoInteractions(cardDecisionService);
    }

    @ParameterizedTest(name = "invalid {0} -> fieldError={1}")
    @MethodSource("invalidFieldCases")
    void additionalFieldValidationReturns400OnExpectedField(String caseName, String expectedField,
                                                            Map<String, Object> payload) throws Exception {
        mockMvc.perform(post("/api/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem(expectedField)));

        verifyNoInteractions(cardDecisionService);
    }

    private static Stream<Arguments> invalidFieldCases() {
        return Stream.of(
                Arguments.of("negative annual salary", "annualSalaryUsd",
                        withField(DocumentType.PASSPORT, "Z1000012", "annualSalaryUsd", new BigDecimal("-1"))),
                Arguments.of("salary exceeding 10000000", "annualSalaryUsd",
                        withField(DocumentType.PASSPORT, "Z1000013", "annualSalaryUsd", new BigDecimal("10000000.01"))),
                Arguments.of("salary with more than 2 decimals", "annualSalaryUsd",
                        withField(DocumentType.PASSPORT, "Z1000014", "annualSalaryUsd", new BigDecimal("50000.123"))),
                Arguments.of("negative existing card count", "existingCardCount",
                        withField(DocumentType.PASSPORT, "Z1000015", "existingCardCount", -1)),
                Arguments.of("existing card count greater than 20", "existingCardCount",
                        withField(DocumentType.PASSPORT, "Z1000016", "existingCardCount", 21)),
                Arguments.of("missing existing card count", "existingCardCount",
                        withoutField(DocumentType.PASSPORT, "Z1000017", "existingCardCount")),
                Arguments.of("invalid email", "email",
                        withField(DocumentType.PASSPORT, "Z1000018", "email", "not-an-email")),
                Arguments.of("invalid phone number", "phone",
                        withField(DocumentType.PASSPORT, "Z1000019", "phone", "12345")),
                Arguments.of("blank employer name", "employerName",
                        withField(DocumentType.PASSPORT, "Z1000020", "employerName", "   ")),
                Arguments.of("invalid passport", "documentNumber",
                        validPayload(DocumentType.PASSPORT, "1234567")),
                Arguments.of("invalid PAN", "documentNumber",
                        validPayload(DocumentType.PAN, "ABC123"))
        );
    }

    private static Map<String, Object> validPayload(DocumentType documentType, String documentNumber) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("fullName", "Synthetic Applicant");
        map.put("dateOfBirth", LocalDate.now().minusYears(25).toString());
        map.put("email", "applicant@example.com");
        map.put("phone", "9876543210");
        map.put("employmentType", EmploymentType.SALARIED.name());
        map.put("employerName", "Sample Corp");
        map.put("annualSalaryUsd", new BigDecimal("250000"));
        map.put("existingCardCount", 0);
        map.put("documentType", documentType.name());
        map.put("documentNumber", documentNumber);
        return map;
    }

    private static Map<String, Object> withField(DocumentType documentType, String documentNumber,
                                                 String field, Object value) {
        Map<String, Object> map = validPayload(documentType, documentNumber);
        map.put(field, value);
        return map;
    }

    private static Map<String, Object> withoutField(DocumentType documentType, String documentNumber,
                                                    String field) {
        Map<String, Object> map = validPayload(documentType, documentNumber);
        map.remove(field);
        return map;
    }
}
