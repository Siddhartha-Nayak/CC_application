package com.squad.creditcard.card;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

class DecisionRulesTest {

    private final DecisionRules rules = new DecisionRules();

    @Test
    void shouldApprovePlatinum() {
        CardDecision result = rules.evaluate(650);

        assertEquals(Decision.APPROVED, result.decision());
        assertEquals(CardType.PLATINUM, result.cardType());
        assertEquals(new BigDecimal("400000"), result.creditLimitInr());
    }

    @Test
    void shouldApproveGold() {
        CardDecision result = rules.evaluate(499);

        assertEquals(Decision.APPROVED, result.decision());
        assertEquals(CardType.GOLD, result.cardType());
        assertEquals(new BigDecimal("200000"), result.creditLimitInr());
    }

    @Test
    void shouldApproveVisa() {
        CardDecision result = rules.evaluate(299);

        assertEquals(Decision.APPROVED, result.decision());
        assertEquals(CardType.VISA, result.cardType());
        assertEquals(new BigDecimal("100000"), result.creditLimitInr());
    }

    @Test
    void shouldRequireDocuments() {
        CardDecision result = rules.evaluate(149);

        assertEquals(Decision.DOCUMENTS_REQUIRED, result.decision());
        assertNull(result.cardType());
        assertNull(result.creditLimitInr());
    }

    @Test
    void shouldRejectApplication() {
        CardDecision result = rules.evaluate(49);

        assertEquals(Decision.REJECTED, result.decision());
        assertNull(result.cardType());
        assertNull(result.creditLimitInr());
    }

    @Test
    void shouldHandleBoundaryScores() {
        assertEquals(Decision.APPROVED, rules.evaluate(500).decision());
        assertEquals(Decision.APPROVED, rules.evaluate(300).decision());
        assertEquals(Decision.APPROVED, rules.evaluate(150).decision());
        assertEquals(Decision.DOCUMENTS_REQUIRED, rules.evaluate(50).decision());
        assertEquals(Decision.REJECTED, rules.evaluate(0).decision());
    }

    @Test
    void shouldAcceptAnyStoredScore() {
        assertEquals(CardType.PLATINUM, rules.evaluate(1001).cardType());
        assertEquals(Decision.REJECTED, rules.evaluate(-1).decision());
    }
}
