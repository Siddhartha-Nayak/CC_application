package com.squad.creditcard.card;

import java.math.BigDecimal;
import org.springframework.stereotype.Service;

/** Temporary. Person 3 deletes this file in their commit 2. */
@Service
class StubCardDecisionService implements CardDecisionService {
    @Override
    public CardDecision decide(CardRequest request) {
        return new CardDecision(Decision.APPROVED, CardType.GOLD, new BigDecimal("20000"),
                "4000000000000002", "0000");
    }
}
