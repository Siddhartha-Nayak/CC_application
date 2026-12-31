package com.squad.creditcard.card;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record PinChangeRequest(
        @NotNull(message = "Card number is required")
        @Pattern(regexp = "[0-9]{16}", message = "Card number must be 16 digits")
        String cardNumber,

        @NotNull(message = "First-time PIN is required")
        @Pattern(regexp = "[0-9]{4}", message = "First-time PIN must be 4 digits")
        String firstTimePin,

        @NotBlank(message = "Document number is required")
        String documentNumber,

        @NotNull(message = "New PIN is required")
        @Pattern(regexp = "[0-9]{4}", message = "New PIN must be 4 digits")
        String newPin,

        @NotNull(message = "Confirmation PIN is required")
        @Pattern(regexp = "[0-9]{4}", message = "Confirmation PIN must be 4 digits")
        String confirmPin
) {
    /** Every value here is sensitive, so none of them is printed. */
    @Override
    public String toString() {
        return "PinChangeRequest[hidden]";
    }
}
