package com.squad.creditcard.card;

import java.math.BigDecimal;
import java.util.List;
import java.util.function.IntPredicate;

public class DecisionRules {

    private record Rule(
            IntPredicate condition,
            Decision decision,
            CardType cardType,
            BigDecimal creditLimit) {
    }

    private static final List<Rule> RULES = List.of(
            new Rule(score -> score >= 500, Decision.APPROVED,
                    CardType.PLATINUM, new BigDecimal("40000")),
            new Rule(score -> score >= 300, Decision.APPROVED,
                    CardType.GOLD, new BigDecimal("20000")),
            new Rule(score -> score >= 150, Decision.APPROVED,
                    CardType.VISA, new BigDecimal("10000")),
            new Rule(score -> score >= 50, Decision.DOCUMENTS_REQUIRED,
                    null, null),
            new Rule(score -> score >= 0, Decision.REJECTED,
                    null, null)
    );

    public CardDecision evaluate(int score) {
        if (score < 0 || score > 1000) {
            throw new IllegalArgumentException("Score must be between 0 and 1000");
        }

        Rule matchedRule = RULES.stream()
                .filter(rule -> rule.condition().test(score))
                .findFirst()
                .orElseThrow();

        return new CardDecision(
                matchedRule.decision(),
                matchedRule.cardType(),
                matchedRule.creditLimit(),
                null,
                null
        );
    }
}