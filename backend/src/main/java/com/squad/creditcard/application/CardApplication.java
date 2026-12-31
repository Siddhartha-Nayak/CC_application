package com.squad.creditcard.application;

import com.squad.creditcard.card.Decision;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "card_application")
public class CardApplication {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @Enumerated(EnumType.STRING)
    @Column(name = "employment_type", nullable = false, length = 20)
    private EmploymentType employmentType;

    @Column(name = "employer_name", nullable = false, length = 100)
    private String employerName;

    @Column(name = "annual_salary_inr", nullable = false, precision = 12, scale = 2)
    private BigDecimal annualSalaryInr;

    @Column(name = "existing_card_count", nullable = false)
    private int existingCardCount;

    @Column(name = "score", nullable = false)
    private int score;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private Decision status;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected CardApplication() {
    }

    public CardApplication(UUID id, Customer customer, EmploymentType employmentType,
                           String employerName, BigDecimal annualSalaryInr,
                           int existingCardCount, int score, Decision status) {
        this.id = id;
        this.customer = customer;
        this.employmentType = employmentType;
        this.employerName = employerName;
        this.annualSalaryInr = annualSalaryInr;
        this.existingCardCount = existingCardCount;
        this.score = score;
        this.status = status;
        this.createdAt = Instant.now();
    }

    @PrePersist
    void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
    }

    public UUID getId() {
        return id;
    }

    public Customer getCustomer() {
        return customer;
    }

    public EmploymentType getEmploymentType() {
        return employmentType;
    }

    public String getEmployerName() {
        return employerName;
    }

    public BigDecimal getAnnualSalaryInr() {
        return annualSalaryInr;
    }

    public int getExistingCardCount() {
        return existingCardCount;
    }

    public int getScore() {
        return score;
    }

    public Decision getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    @Override
    public String toString() {
        return "CardApplication[id=" + id + ", score=" + score + ", status=" + status + "]";
    }
}
