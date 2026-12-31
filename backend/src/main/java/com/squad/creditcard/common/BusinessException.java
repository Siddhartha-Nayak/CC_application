package com.squad.creditcard.common;

import java.util.List;
import org.springframework.http.HttpStatus;

public class BusinessException extends RuntimeException {
    private final HttpStatus status;
    private final String code;
    private final List<ErrorResponse.FieldError> fieldErrors;

    public BusinessException(HttpStatus status, String code, String message) {
        this(status, code, message, List.of());
    }

    public BusinessException(HttpStatus status, String code, String message,
                             List<ErrorResponse.FieldError> fieldErrors) {
        super(message);
        this.status = status;
        this.code = code;
        this.fieldErrors = List.copyOf(fieldErrors);
    }

    /** A 400 that points at one form field. */
    public static BusinessException invalidField(String field, String message) {
        return new BusinessException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED",
                "Please correct the highlighted fields.",
                List.of(new ErrorResponse.FieldError(field, message)));
    }

    public HttpStatus getStatus() { return status; }
    public String getCode() { return code; }
    public List<ErrorResponse.FieldError> getFieldErrors() { return fieldErrors; }
}
