package com.squad.creditcard.application;

import com.squad.creditcard.card.CardDecision;
import com.squad.creditcard.card.CardType;
import com.squad.creditcard.card.Decision;
import java.math.BigDecimal;
import java.util.UUID;

public record ApplicationResponse(
        UUID applicationId,
        Decision status,
        int score,
        CardType cardType,
        BigDecimal creditLimitUsd,
        String cardNumber,
        String firstTimePin
) {
    public static ApplicationResponse from(CardApplication application, CardDecision cardDecision) {
        boolean approved = cardDecision.decision() == Decision.APPROVED;
        return new ApplicationResponse(
                application.getId(),
                application.getStatus(),
                application.getScore(),
                approved ? cardDecision.cardType() : null,
                approved ? cardDecision.creditLimitUsd() : null,
                approved ? cardDecision.cardNumber() : null,
                approved ? cardDecision.firstTimePin() : null
        );
    }

    @Override
    public String toString() {
        return "ApplicationResponse[applicationId=" + applicationId
                + ", status=" + status
                + ", score=" + score
                + ", cardType=" + cardType
                + ", creditLimitUsd=" + creditLimitUsd + "]";
    }
}
