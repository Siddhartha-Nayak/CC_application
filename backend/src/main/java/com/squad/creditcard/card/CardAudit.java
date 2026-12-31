package com.squad.creditcard.card;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/** One line in the history of a card. It never holds a PIN or a full card number. */
@Entity
@Table(name = "card_audit")
public class CardAudit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "card_id", nullable = false, updatable = false)
    private Long cardId;

    @Column(name = "card_last_four", nullable = false, updatable = false, length = 4)
    private String cardLastFour;

    @Enumerated(EnumType.STRING)
    @Column(name = "event", nullable = false, updatable = false, length = 30)
    private CardEvent event;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected CardAudit() {
    }

    CardAudit(CreditCard card, CardEvent event) {
        this.cardId = card.getId();
        this.cardLastFour = card.lastFourDigits();
        this.event = event;
        this.createdAt = Instant.now();
    }

    public Long getCardId() {
        return cardId;
    }

    public String getCardLastFour() {
        return cardLastFour;
    }

    public CardEvent getEvent() {
        return event;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
