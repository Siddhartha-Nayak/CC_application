package com.squad.creditcard.card;

import java.security.SecureRandom;
import java.util.Locale;
import org.springframework.stereotype.Component;

@Component
public class PinGenerator {

    private final SecureRandom secureRandom = new SecureRandom();

    public String generate() {
        return String.format(Locale.ROOT, "%04d", secureRandom.nextInt(10_000));
    }
}