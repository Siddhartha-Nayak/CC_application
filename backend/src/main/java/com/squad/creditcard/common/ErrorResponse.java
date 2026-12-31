package com.squad.creditcard.common;

import java.util.List;

public record ErrorResponse(int status, String code, String message, List<FieldError> fieldErrors) {
    public record FieldError(String field, String message) {}
}
