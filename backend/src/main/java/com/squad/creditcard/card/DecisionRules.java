package com.squad.creditcard.card;

import java.math.BigDecimal;
import java.util.List;
import java.util.function.IntPredicate;
import org.springframework.stereotype.Component;

@Component
public class DecisionRules {

    private record Rule(
            IntPredicate condition,
            Decision decision,
            CardType cardType,
            BigDecimal creditLimit) {
    }

    private static final List<Rule> RULES = List.of(
            new Rule(score -> score >= 500, Decision.APPROVED,
                    CardType.PLATINUM, new BigDecimal("400000")),
            new Rule(score -> score >= 300, Decision.APPROVED,
                    CardType.GOLD, new BigDecimal("200000")),
            new Rule(score -> score >= 150, Decision.APPROVED,
                    CardType.VISA, new BigDecimal("100000")),
            new Rule(score -> score >= 50, Decision.DOCUMENTS_REQUIRED,
                    null, null),
            new Rule(score -> true, Decision.REJECTED,
                    null, null)
    );

    public CardDecision evaluate(int score) {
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