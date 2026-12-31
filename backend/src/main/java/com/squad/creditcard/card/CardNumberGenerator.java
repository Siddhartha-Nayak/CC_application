package com.squad.creditcard.card;

import java.security.SecureRandom;
import org.springframework.stereotype.Component;

@Component
public class CardNumberGenerator {

    private final SecureRandom secureRandom = new SecureRandom();

    public String generate() {
        StringBuilder cardNumber = new StringBuilder("4");

        for (int i = 0; i < 14; i++) {
            cardNumber.append(secureRandom.nextInt(10));
        }

        int sum = 0;
        for (int i = 0; i < 15; i++) {
            int digit = cardNumber.charAt(i) - '0';

            if (i % 2 == 0) {
                digit *= 2;
                if (digit > 9) {
                    digit -= 9;
                }
            }

            sum += digit;
        }

        int checkDigit = (10 - sum % 10) % 10;
        cardNumber.append(checkDigit);
        return cardNumber.toString();
    }
}