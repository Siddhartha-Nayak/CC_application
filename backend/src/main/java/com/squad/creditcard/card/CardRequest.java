package com.squad.creditcard.card;

import com.squad.creditcard.common.DocumentType;
import java.util.UUID;

public record CardRequest(UUID applicationId, DocumentType documentType,
                          String documentNumber, int score) {}
