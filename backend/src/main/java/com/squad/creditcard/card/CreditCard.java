package com.squad.creditcard.card;

import com.squad.creditcard.common.DocumentType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "credit_card")
public class CreditCard {

    static final int MAX_FAILED_ATTEMPTS = 3;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "application_id", nullable = false, unique = true, updatable = false)
    private UUID applicationId;

    @Column(name = "card_number", nullable = false, unique = true, updatable = false, length = 16)
    private String cardNumber;

    @Enumerated(EnumType.STRING)
    @Column(name = "card_type", nullable = false, length = 20)
    private CardType cardType;

    @Column(name = "credit_limit_inr", nullable = false, precision = 12, scale = 2)
    private BigDecimal creditLimitInr;

    @Enumerated(EnumType.STRING)
    @Column(name = "document_type", nullable = false, length = 20)
    private DocumentType documentType;

    @Column(name = "document_number", nullable = false, length = 32)
    private String documentNumber;

    @Column(name = "pin_hash", nullable = false, length = 100)
    private String pinHash;

    @Column(name = "pin_changed", nullable = false)
    private boolean pinChanged;

    @Column(name = "failed_attempts", nullable = false)
    private int failedAttempts;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected CreditCard() {
    }

    CreditCard(CardRequest request, String cardNumber, CardType cardType,
               BigDecimal creditLimitInr, String pinHash) {
        this.applicationId = request.applicationId();
        this.documentType = request.documentType();
        this.documentNumber = request.documentNumber();
        this.cardNumber = cardNumber;
        this.cardType = cardType;
        this.creditLimitInr = creditLimitInr;
        this.pinHash = pinHash;
        this.createdAt = Instant.now();
    }

    boolean isLocked() {
        return failedAttempts >= MAX_FAILED_ATTEMPTS;
    }

    void recordFailedAttempt() {
        failedAttempts++;
    }

    void changePin(String newPinHash) {
        this.pinHash = newPinHash;
        this.pinChanged = true;
        this.failedAttempts = 0;
    }

    String lastFourDigits() {
        return cardNumber.substring(cardNumber.length() - 4);
    }

    public Long getId() {
        return id;
    }

    public String getCardNumber() {
        return cardNumber;
    }

    public CardType getCardType() {
        return cardType;
    }

    public BigDecimal getCreditLimitInr() {
        return creditLimitInr;
    }

    public String getDocumentNumber() {
        return documentNumber;
    }

    public String getPinHash() {
        return pinHash;
    }

    public boolean isPinChanged() {
        return pinChanged;
    }

    public int getFailedAttempts() {
        return failedAttempts;
    }

    /** Leaves out the card number and the PIN hash, so neither can end up in a log. */
    @Override
    public String toString() {
        return "CreditCard[id=" + id + ", cardType=" + cardType + "]";
    }
}
