package com.squad.creditcard.rating;

import com.squad.creditcard.common.DocumentType;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
class CreditScoreDataInitializer implements ApplicationRunner {

    private final CreditScoreRepository repository;

    CreditScoreDataInitializer(CreditScoreRepository repository) {
        this.repository = repository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seedIfMissing(DocumentType.PASSPORT, "S0000650", 650);
        seedIfMissing(DocumentType.PASSPORT, "S0000020", 20);
    }

    private void seedIfMissing(DocumentType documentType, String documentNumber, int score) {
        if (repository.findByDocumentTypeAndDocumentNumber(documentType, documentNumber).isEmpty()) {
            repository.save(new CreditScore(documentType, documentNumber, score));
        }
    }
}
