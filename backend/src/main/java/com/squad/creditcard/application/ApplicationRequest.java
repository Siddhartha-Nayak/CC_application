package com.squad.creditcard.application;

import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import com.squad.creditcard.common.DocumentType;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ApplicationRequest(
        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 100, message = "Full name must be between 2 and 100 characters")
        String fullName,

        @NotNull(message = "Date of birth is required")
        @Adult(message = "Applicant must be at least 18 years old")
        LocalDate dateOfBirth,

        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        String email,

        @NotBlank(message = "Phone is required")
        @Pattern(regexp = "^\\+?[0-9]{10,15}$",
                message = "Phone must be 10 to 15 digits with an optional leading +")
        String phone,

        @NotNull(message = "Employment type is required")
        EmploymentType employmentType,

        @NotBlank(message = "Employer name is required")
        @Size(min = 2, max = 100, message = "Employer name must be between 2 and 100 characters")
        String employerName,

        @NotNull(message = "Annual salary is required")
        @DecimalMin(value = "0", message = "Annual salary must be at least 0")
        @DecimalMax(value = "10000000", message = "Annual salary must not exceed 10,000,000")
        @Digits(integer = 8, fraction = 2, message = "Annual salary must have at most 2 decimal places")
        BigDecimal annualSalaryUsd,

        @NotNull(message = "Existing card count is required")
        @Min(value = 0, message = "Existing card count must be at least 0")
        @Max(value = 20, message = "Existing card count must not exceed 20")
        @JsonDeserialize(using = StrictIntegerDeserializer.class)
        Integer existingCardCount,

        @NotNull(message = "Document type is required")
        DocumentType documentType,

        @NotBlank(message = "Document number is required")
        String documentNumber
) {}
