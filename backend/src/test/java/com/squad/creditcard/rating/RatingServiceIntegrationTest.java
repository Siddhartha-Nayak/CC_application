package com.squad.creditcard.rating;

import static org.assertj.core.api.Assertions.assertThat;

import com.squad.creditcard.common.DocumentType;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class RatingServiceIntegrationTest {

    @Autowired
    private RatingService ratingService;

    @Autowired
    private CreditScoreRepository repository;

    @Autowired
    private CreditScoreDataInitializer dataInitializer;

    @Test
    void returnsExistingStoredScoreUnchangedEvenWhenSalaryOrCardCountChanges() {
        int demoHighScore = ratingService.getScore(new ScoreRequest(
                DocumentType.PASSPORT, "S0000650", new BigDecimal("1000"), 0));
        int demoLowScore = ratingService.getScore(new ScoreRequest(
                DocumentType.PASSPORT, "S0000020", new BigDecimal("500000"), 0));

        assertThat(demoHighScore).isEqualTo(650);
        assertThat(demoLowScore).isEqualTo(20);
    }

    @Test
    void persistsNewlyCalculatedScoreInDatabase() {
        ScoreRequest request = new ScoreRequest(
                DocumentType.PAN, "ABCDE1234F", new BigDecimal("250000"), 1);

        int score = ratingService.getScore(request);

        assertThat(score).isEqualTo(500);
        CreditScore saved = repository.findByDocumentTypeAndDocumentNumber(DocumentType.PAN, "ABCDE1234F")
                .orElseThrow();
        assertThat(saved.getScore()).isEqualTo(500);
        assertThat(saved.getCreatedAt()).isNotNull();
    }

    @Test
    void applyingAgainAfterTheLowestScoreCalculatesANewScoreInTheSameRecord() {
        ScoreRequest firstRequest = new ScoreRequest(
                DocumentType.PASSPORT, "B7654321", new BigDecimal("49999.99"), 0);
        ScoreRequest secondRequest = new ScoreRequest(
                DocumentType.PASSPORT, "B7654321", new BigDecimal("300000"), 2);

        long countBefore = repository.count();
        int firstScore = ratingService.getScore(firstRequest);
        int secondScore = ratingService.getScore(secondRequest);
        long countAfter = repository.count();

        assertThat(firstScore).isEqualTo(50);
        assertThat(secondScore).isEqualTo(300);
        assertThat(countAfter).isEqualTo(countBefore + 1);
        assertThat(repository.findByDocumentTypeAndDocumentNumber(DocumentType.PASSPORT, "B7654321"))
                .get()
                .extracting(CreditScore::getScore)
                .isEqualTo(300);
    }

    @Test
    void keepsAnyOtherStoredScoreWhenTheSalaryChanges() {
        int firstScore = ratingService.getScore(new ScoreRequest(
                DocumentType.PASSPORT, "B7654322", new BigDecimal("100000"), 0));
        int secondScore = ratingService.getScore(new ScoreRequest(
                DocumentType.PASSPORT, "B7654322", new BigDecimal("300000"), 0));

        assertThat(firstScore).isEqualTo(150);
        assertThat(secondScore).isEqualTo(150);
    }

    @Test
    void initializesBothDemoRecordsCorrectly() {
        CreditScore highDemo = repository.findByDocumentTypeAndDocumentNumber(DocumentType.PASSPORT, "S0000650")
                .orElseThrow();
        CreditScore lowDemo = repository.findByDocumentTypeAndDocumentNumber(DocumentType.PASSPORT, "S0000020")
                .orElseThrow();

        assertThat(highDemo.getScore()).isEqualTo(650);
        assertThat(lowDemo.getScore()).isEqualTo(20);
    }

    @Test
    void rerunningInitializationDoesNotDuplicateDemoRecords() {
        long countBefore = repository.count();

        dataInitializer.run(new DefaultApplicationArguments());

        long countAfter = repository.count();
        assertThat(countAfter).isEqualTo(countBefore);
        assertThat(repository.findByDocumentTypeAndDocumentNumber(DocumentType.PASSPORT, "S0000650"))
                .get()
                .extracting(CreditScore::getScore)
                .isEqualTo(650);
        assertThat(repository.findByDocumentTypeAndDocumentNumber(DocumentType.PASSPORT, "S0000020"))
                .get()
                .extracting(CreditScore::getScore)
                .isEqualTo(20);
    }
}
