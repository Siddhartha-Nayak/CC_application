package com.squad.creditcard.card;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PinGeneratorTest {

    private final PinGenerator generator = new PinGenerator();

    @Test
    void shouldGenerateFourDigitPins() {
        for (int i = 0; i < 1000; i++) {
            String pin = generator.generate();

            assertNotNull(pin);
            assertTrue(pin.matches("[0-9]{4}"));
        }
    }
}