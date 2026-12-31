package com.squad.creditcard.card;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import com.squad.creditcard.common.DocumentType;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class CardDecisionServiceTest {

    @Autowired
    private CardDecisionService service;
    @Autowired
    private CreditCardRepository cards;
    @Autowired
    private CardAuditRepository audits;
    @Autowired
    private PasswordEncoder pinEncoder;
    @MockitoSpyBean
    private CardNumberGenerator numbers;

    @ParameterizedTest
    @CsvSource({"650, PLATINUM, 400000", "300, GOLD, 200000", "150, VISA, 100000"})
    void approvedScoreCreatesOneCardWithAHashedPin(int score, CardType type, String limit) {
        CardDecision decision = service.decide(request(score));

        assertThat(decision.decision()).isEqualTo(Decision.APPROVED);
        assertThat(decision.cardType()).isEqualTo(type);
        assertThat(decision.creditLimitInr()).isEqualByComparingTo(limit);
        assertThat(decision.firstTimePin()).matches("[0-9]{4}");

        assertThat(cards.findAll()).singleElement().satisfies(card -> {
            assertThat(card.getCardNumber()).isEqualTo(decision.cardNumber());
            assertThat(card.getPinHash()).isNotEqualTo(decision.firstTimePin());
            assertThat(pinEncoder.matches(decision.firstTimePin(), card.getPinHash())).isTrue();
            assertThat(card.isPinChanged()).isFalse();
            assertThat(card.toString()).doesNotContain(card.getCardNumber(), card.getPinHash());
        });
        assertThat(audits.findAll()).singleElement().satisfies(audit -> {
            assertThat(audit.getEvent()).isEqualTo(CardEvent.CARD_ISSUED);
            assertThat(decision.cardNumber()).endsWith(audit.getCardLastFour());
        });
    }

    @ParameterizedTest
    @CsvSource({"50, DOCUMENTS_REQUIRED", "20, REJECTED"})
    void otherScoresCreateNothing(int score, Decision expected) {
        assertThat(service.decide(request(score)))
                .isEqualTo(new CardDecision(expected, null, null, null, null));
        assertThat(cards.count()).isZero();
        assertThat(audits.count()).isZero();
    }

    @Test
    void aCardNumberInUseIsNotIssuedAgain() {
        when(numbers.generate()).thenReturn("4000000000000002", "4000000000000002", "4000000000000010");

        assertThat(service.decide(request(500)).cardNumber()).isEqualTo("4000000000000002");
        assertThat(service.decide(request(500)).cardNumber()).isEqualTo("4000000000000010");
    }

    private static CardRequest request(int score) {
        return new CardRequest(UUID.randomUUID(), DocumentType.PASSPORT, "J1234567", score);
    }
}
