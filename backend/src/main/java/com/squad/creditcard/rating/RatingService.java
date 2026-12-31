package com.squad.creditcard.rating;

import java.util.Locale;
import java.util.Objects;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RatingService {

    private final CreditScoreRepository repository;
    private final CreditScoreCalculator calculator;

    public RatingService(CreditScoreRepository repository, CreditScoreCalculator calculator) {
        this.repository = repository;
        this.calculator = calculator;
    }

    @Transactional
    public int getScore(ScoreRequest request) {
        Objects.requireNonNull(request, "ScoreRequest must not be null");
        Objects.requireNonNull(request.documentType(), "DocumentType must not be null");
        Objects.requireNonNull(request.documentNumber(), "DocumentNumber must not be null");

        String normalizedDocumentNumber = request.documentNumber().trim().toUpperCase(Locale.ROOT);

        CreditScore stored = repository
                .findByDocumentTypeAndDocumentNumber(request.documentType(), normalizedDocumentNumber)
                .orElse(null);
        if (stored == null) {
            int calculatedScore = calculator.calculate(request);
            repository.save(new CreditScore(request.documentType(), normalizedDocumentNumber, calculatedScore));
            return calculatedScore;
        }
        // The customer was asked for more, so applying again counts the new salary and card count.
        if (stored.getScore() == CreditScoreCalculator.LOWEST_SCORE) {
            stored.updateScore(calculator.calculate(request));
        }
        return stored.getScore();
    }
}
