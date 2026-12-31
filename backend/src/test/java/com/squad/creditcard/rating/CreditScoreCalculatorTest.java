package com.squad.creditcard.rating;

import static org.assertj.core.api.Assertions.assertThat;

import com.squad.creditcard.common.DocumentType;
import java.math.BigDecimal;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class CreditScoreCalculatorTest {

    private final CreditScoreCalculator calculator = new CreditScoreCalculator();

    @ParameterizedTest(name = "salary={0}, existingCards={1} -> expectedScore={2}")
    @CsvSource({
            "49999.99, 0, 50",
            "50000, 0, 150",
            "200000, 0, 150",
            "200000.01, 0, 500",
            "250000, 2, 300",
            "250000, 1, 500",
            "0, 0, 50",
            "10000, 2, 300",
            "0, 3, 300"
    })
    void calculatesScoreAccordingToPriorityRules(String salary, int existingCards, int expectedScore) {
        ScoreRequest request = new ScoreRequest(
                DocumentType.PASSPORT,
                "A1234567",
                new BigDecimal(salary),
                existingCards
        );

        int actualScore = calculator.calculate(request);

        assertThat(actualScore).isEqualTo(expectedScore);
    }
}
