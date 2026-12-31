package com.squad.creditcard.rating;

import java.math.BigDecimal;
import java.util.List;
import java.util.Objects;
import java.util.function.Predicate;
import org.springframework.stereotype.Component;

@Component
public class CreditScoreCalculator {

    /** Leads to "more documents needed", which is not a final answer. */
    static final int LOWEST_SCORE = 50;

    private static final BigDecimal HIGH_SALARY_THRESHOLD = new BigDecimal("200000");
    private static final BigDecimal MID_SALARY_THRESHOLD = new BigDecimal("50000");

    private record Rule(Predicate<ScoreRequest> condition, int score) {}

    private static final List<Rule> RULES = List.of(
            new Rule(req -> req.existingCardCount() >= 2, 300),
            new Rule(req -> req.annualSalaryUsd().compareTo(HIGH_SALARY_THRESHOLD) > 0, 500),
            new Rule(req -> req.annualSalaryUsd().compareTo(MID_SALARY_THRESHOLD) >= 0
                    && req.annualSalaryUsd().compareTo(HIGH_SALARY_THRESHOLD) <= 0, 150),
            new Rule(req -> req.annualSalaryUsd().compareTo(MID_SALARY_THRESHOLD) < 0, LOWEST_SCORE)
    );

    public int calculate(ScoreRequest request) {
        Objects.requireNonNull(request, "ScoreRequest must not be null");
        Objects.requireNonNull(request.annualSalaryUsd(), "Annual salary must not be null");

        return RULES.stream()
                .filter(rule -> rule.condition().test(request))
                .map(Rule::score)
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("No matching credit score rule found"));
    }
}
