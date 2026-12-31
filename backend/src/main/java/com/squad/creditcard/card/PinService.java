package com.squad.creditcard.card;

import com.squad.creditcard.common.BusinessException;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PinService {

    private static final Logger log = LoggerFactory.getLogger(PinService.class);

    private final CreditCardRepository cardRepository;
    private final CardAuditRepository auditRepository;
    private final PasswordEncoder pinEncoder;

    PinService(CreditCardRepository cardRepository, CardAuditRepository auditRepository,
               PasswordEncoder pinEncoder) {
        this.cardRepository = cardRepository;
        this.auditRepository = auditRepository;
        this.pinEncoder = pinEncoder;
    }

    /**
     * An exception normally undoes everything done in the transaction. That would also undo the
     * failed-attempt count, and the card would never lock, so a BusinessException keeps the changes.
     */
    @Transactional(noRollbackFor = BusinessException.class)
    public void changePin(PinChangeRequest request) {
        if (!request.newPin().equals(request.confirmPin())) {
            throw BusinessException.invalidField("confirmPin", "The two new PINs do not match");
        }
        if (request.newPin().equals(request.firstTimePin())) {
            throw BusinessException.invalidField("newPin",
                    "Choose a PIN that is different from your first-time PIN");
        }

        CreditCard card = cardRepository.findByCardNumber(request.cardNumber())
                .orElseThrow(PinService::detailsDoNotMatch);
        if (card.isLocked()) {
            throw new BusinessException(HttpStatus.LOCKED, "CARD_LOCKED",
                    "PIN change is locked after 3 failed attempts.");
        }
        if (card.isPinChanged()) {
            throw detailsDoNotMatch();
        }
        if (!isOwner(card, request)) {
            card.recordFailedAttempt();
            record(card, CardEvent.PIN_CHANGE_FAILED);
            throw detailsDoNotMatch();
        }

        card.changePin(pinEncoder.encode(request.newPin()));
        record(card, CardEvent.PIN_CHANGED);
    }

    private boolean isOwner(CreditCard card, PinChangeRequest request) {
        String documentNumber = request.documentNumber().trim().toUpperCase(Locale.ROOT);
        return card.getDocumentNumber().equals(documentNumber)
                && pinEncoder.matches(request.firstTimePin(), card.getPinHash());
    }

    private void record(CreditCard card, CardEvent event) {
        auditRepository.save(new CardAudit(card, event));
        log.info("Card id={} event={}", card.getId(), event);
    }

    /** One message for every mismatch, so it does not reveal which detail was wrong. */
    private static BusinessException detailsDoNotMatch() {
        return new BusinessException(HttpStatus.UNPROCESSABLE_ENTITY, "CARD_DETAILS_MISMATCH",
                "The card details do not match our records.");
    }
}
