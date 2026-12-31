package com.squad.creditcard.rating;

import com.squad.creditcard.common.DocumentType;
import java.math.BigDecimal;

public record ScoreRequest(DocumentType documentType, String documentNumber,
                           BigDecimal annualSalaryUsd, int existingCardCount) {}
