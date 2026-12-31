package com.squad.creditcard.application;

import com.squad.creditcard.card.Decision;
import com.squad.creditcard.common.DocumentType;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface CardApplicationRepository extends JpaRepository<CardApplication, UUID> {
    boolean existsByCustomerDocumentTypeAndCustomerDocumentNumberAndStatus(
            DocumentType documentType, String documentNumber, Decision status);
}
