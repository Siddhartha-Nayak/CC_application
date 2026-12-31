package com.squad.creditcard.card;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.squad.creditcard.common.DocumentType;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/** Not transactional on purpose: a test transaction would hide a lost failed-attempt count. */
@SpringBootTest
@AutoConfigureMockMvc
@ExtendWith(OutputCaptureExtension.class)
class PinChangeTest {

    private static final String DOCUMENT = "P1234567";
    private static final String NEW_PIN = "4821";
    private static final String OTHER_NEW_PIN = "7305";

    @Autowired
    private MockMvc mvc;
    @Autowired
    private ObjectMapper json;
    @Autowired
    private CardDecisionService decisions;
    @Autowired
    private CreditCardRepository cards;
    @Autowired
    private CardAuditRepository audits;
    @Autowired
    private PasswordEncoder pinEncoder;

    private String cardNumber;
    private String pin;
    private String wrongPin;

    @BeforeEach
    void issueCard() {
        audits.deleteAll();
        cards.deleteAll();
        CardDecision card;
        do { // Keeps the random first-time PIN away from the new PINs used below.
            audits.deleteAll();
            cards.deleteAll();
            card = decisions.decide(new CardRequest(UUID.randomUUID(), DocumentType.PASSPORT, DOCUMENT, 500));
        } while (List.of(NEW_PIN, OTHER_NEW_PIN).contains(card.firstTimePin()));
        cardNumber = card.cardNumber();
        pin = card.firstTimePin();
        wrongPin = pin.equals("1111") ? "2222" : "1111";
    }

    @Test
    void correctDetailsChangeThePinAndAreAudited() throws Exception {
        change(cardNumber, pin, " p1234567 ", NEW_PIN, NEW_PIN).andExpect(status().isNoContent());

        assertThat(card().isPinChanged()).isTrue();
        assertThat(pinEncoder.matches(NEW_PIN, card().getPinHash())).isTrue();
        assertThat(events()).containsExactly(CardEvent.CARD_ISSUED, CardEvent.PIN_CHANGED);
    }

    @Test
    void everyMismatchGivesTheSameAnswer() throws Exception {
        String unknownCard = cardNumber.equals("4000000000000002") ? "4000000000000010" : "4000000000000002";
        List<String> answers = List.of(
                body(change(cardNumber, wrongPin, DOCUMENT, NEW_PIN, NEW_PIN)),
                body(change(cardNumber, pin, "Z9999999", NEW_PIN, NEW_PIN)),
                body(change(unknownCard, pin, DOCUMENT, NEW_PIN, NEW_PIN)));

        assertThat(answers).containsOnly(answers.get(0));
        assertThat(answers.get(0)).contains("\"status\":422", "CARD_DETAILS_MISMATCH");
        assertThat(card().getFailedAttempts()).isEqualTo(2);
    }

    @Test
    void threeFailedAttemptsLockTheCardEvenForCorrectDetails() throws Exception {
        for (int i = 0; i < 3; i++) {
            change(cardNumber, wrongPin, DOCUMENT, NEW_PIN, NEW_PIN)
                    .andExpect(status().isUnprocessableEntity());
        }

        change(cardNumber, pin, DOCUMENT, NEW_PIN, NEW_PIN)
                .andExpect(status().isLocked())
                .andExpect(jsonPath("$.code").value("CARD_LOCKED"));
        assertThat(card().getFailedAttempts()).isEqualTo(3);
        assertThat(card().isPinChanged()).isFalse();
        assertThat(events()).containsExactly(CardEvent.CARD_ISSUED, CardEvent.PIN_CHANGE_FAILED,
                CardEvent.PIN_CHANGE_FAILED, CardEvent.PIN_CHANGE_FAILED);
    }

    @Test
    void attemptsSentTogetherCannotGetAroundTheLock() throws Exception {
        Callable<Integer> attempt = () -> change(cardNumber, wrongPin, DOCUMENT, NEW_PIN, NEW_PIN)
                .andReturn().getResponse().getStatus();
        List<Integer> statuses = new ArrayList<>();
        ExecutorService pool = Executors.newFixedThreadPool(6);
        try {
            for (var result : pool.invokeAll(List.of(attempt, attempt, attempt, attempt, attempt, attempt))) {
                statuses.add(result.get());
            }
        } finally {
            pool.shutdown();
        }

        assertThat(statuses).containsExactlyInAnyOrder(422, 422, 422, 423, 423, 423);
        assertThat(card().getFailedAttempts()).isEqualTo(3);
    }

    @Test
    void theFirstTimePinWorksOnlyOnce() throws Exception {
        change(cardNumber, pin, DOCUMENT, NEW_PIN, NEW_PIN).andExpect(status().isNoContent());

        change(cardNumber, pin, DOCUMENT, OTHER_NEW_PIN, OTHER_NEW_PIN).andExpect(status().isUnprocessableEntity());
        change(cardNumber, NEW_PIN, DOCUMENT, OTHER_NEW_PIN, OTHER_NEW_PIN).andExpect(status().isUnprocessableEntity());
        assertThat(pinEncoder.matches(NEW_PIN, card().getPinHash())).isTrue();
    }

    @Test
    void invalidNewPinsAreRefusedWithoutCountingAsAnAttempt() throws Exception {
        change(cardNumber, pin, DOCUMENT, NEW_PIN, OTHER_NEW_PIN)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("confirmPin"));
        change(cardNumber, pin, DOCUMENT, pin, pin)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("newPin"));
        change("123", "12", " ", "12a4", "")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.length()").value(5));
        assertThat(card().getFailedAttempts()).isZero();
    }

    @Test
    void anEmptyRequestNamesEveryField() throws Exception {
        send("/api/cards/pin", Map.of())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fieldErrors.length()").value(5));
    }

    @Test
    void aCustomerCanApplyAndThenChangeThePin(CapturedOutput output) throws Exception {
        String document = "F7654321";
        String response = body(send("/api/applications", Map.of(
                "fullName", "Priya Nair", "dateOfBirth", "1995-05-20", "email", "test@example.com",
                "phone", "9876543210", "employmentType", "SALARIED", "employerName", "Sample Ltd",
                "annualSalaryInr", 2500000, "existingCardCount", 0,
                "documentType", "PASSPORT", "documentNumber", document))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cardType").value("PLATINUM")));
        String newCard = json.readTree(response).get("cardNumber").asText();
        String firstPin = json.readTree(response).get("firstTimePin").asText();
        String chosenPin = firstPin.equals(NEW_PIN) ? OTHER_NEW_PIN : NEW_PIN;

        change(newCard, firstPin, document, chosenPin, chosenPin).andExpect(status().isNoContent());

        assertThat(output.getAll()).contains("event=PIN_CHANGED").doesNotContain(newCard);
        assertThat(output.getAll().lines().filter(line -> line.contains("creditcard.card")))
                .isNotEmpty()
                .allSatisfy(line -> assertThat(line.toLowerCase()).doesNotContain("pin=", "hash"));
    }

    private ResultActions change(String card, String firstPin, String document, String newPin,
                                 String confirmPin) throws Exception {
        return send("/api/cards/pin", Map.of("cardNumber", card, "firstTimePin", firstPin,
                "documentNumber", document, "newPin", newPin, "confirmPin", confirmPin));
    }

    private ResultActions send(String url, Map<String, ?> body) throws Exception {
        return mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(body)));
    }

    private static String body(ResultActions actions) throws Exception {
        return actions.andReturn().getResponse().getContentAsString();
    }

    private CreditCard card() {
        return cards.findAll().stream()
                .filter(card -> card.getCardNumber().equals(cardNumber)).findFirst().orElseThrow();
    }

    private List<CardEvent> events() {
        return audits.findByCardIdOrderById(card().getId()).stream().map(CardAudit::getEvent).toList();
    }
}
