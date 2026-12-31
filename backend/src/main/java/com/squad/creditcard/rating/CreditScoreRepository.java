package com.squad.creditcard.rating;

import com.squad.creditcard.common.DocumentType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

interface CreditScoreRepository extends JpaRepository<CreditScore, Long> {
    Optional<CreditScore> findByDocumentTypeAndDocumentNumber(DocumentType documentType, String documentNumber);
}
