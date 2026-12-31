package com.squad.creditcard.card;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CardNumberGeneratorTest {

    private final CardNumberGenerator generator = new CardNumberGenerator();

    @Test
    void shouldGenerateSixteenDigitLuhnValidCardNumbers() {
        for (int i = 0; i < 1000; i++) {
            String cardNumber = generator.generate();

            assertEquals(16, cardNumber.length());
            assertTrue(cardNumber.matches("[0-9]{16}"));
            assertEquals('4', cardNumber.charAt(0));
            assertTrue(isValidLuhn(cardNumber));
        }
    }

    private boolean isValidLuhn(String number) {
        int sum = 0;
        for (int i = 0; i < number.length(); i++) {
            int digit = number.charAt(i) - '0';
            if (i % 2 == 0) {
                digit *= 2;
                if (digit > 9) {
                    digit -= 9;
                }
            }
            sum += digit;
        }
        return sum % 10 == 0;
    }
}