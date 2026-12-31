package com.squad.creditcard.rating;

import com.squad.creditcard.common.DocumentType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;

@Entity
@Table(
        name = "credit_score",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_credit_score_document",
                columnNames = {"document_type", "document_number"}
        )
)
public class CreditScore {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "document_type", nullable = false, length = 20)
    private DocumentType documentType;

    @Column(name = "document_number", nullable = false, length = 32)
    private String documentNumber;

    @Column(name = "score", nullable = false)
    private int score;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected CreditScore() {
    }

    public CreditScore(DocumentType documentType, String documentNumber, int score) {
        this.documentType = documentType;
        this.documentNumber = documentNumber;
        this.score = score;
        this.createdAt = Instant.now();
    }

    @PrePersist
    void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
    }

    public Long getId() {
        return id;
    }

    public DocumentType getDocumentType() {
        return documentType;
    }

    public String getDocumentNumber() {
        return documentNumber;
    }

    public int getScore() {
        return score;
    }

    void updateScore(int score) {
        this.score = score;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
