package com.squad.creditcard.card;

import java.math.BigDecimal;

/** The last four fields are null unless decision is APPROVED. */
public record CardDecision(Decision decision, CardType cardType, BigDecimal creditLimitUsd,
                           String cardNumber, String firstTimePin) {
    @Override
    public String toString() {
        return "CardDecision[decision=" + decision + ", cardType=" + cardType + "]";
    }
}
