package com.squad.creditcard.card;

import java.util.stream.Stream;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Turns a score into a decision and, if it is approved, creates the card. */
@Service
class DefaultCardDecisionService implements CardDecisionService {

    private static final Logger log = LoggerFactory.getLogger(DefaultCardDecisionService.class);
    private static final int MAX_NUMBER_TRIES = 10;

    private final DecisionRules decisionRules;
    private final CardNumberGenerator cardNumberGenerator;
    private final PinGenerator pinGenerator;
    private final PasswordEncoder pinEncoder;
    private final CreditCardRepository cardRepository;
    private final CardAuditRepository auditRepository;

    DefaultCardDecisionService(DecisionRules decisionRules,
                               CardNumberGenerator cardNumberGenerator,
                               PinGenerator pinGenerator,
                               PasswordEncoder pinEncoder,
                               CreditCardRepository cardRepository,
                               CardAuditRepository auditRepository) {
        this.decisionRules = decisionRules;
        this.cardNumberGenerator = cardNumberGenerator;
        this.pinGenerator = pinGenerator;
        this.pinEncoder = pinEncoder;
        this.cardRepository = cardRepository;
        this.auditRepository = auditRepository;
    }

    @Override
    @Transactional
    public CardDecision decide(CardRequest request) {
        CardDecision outcome = decisionRules.evaluate(request.score());
        if (outcome.decision() != Decision.APPROVED) {
            return outcome;
        }

        String cardNumber = newCardNumber();
        String firstTimePin = pinGenerator.generate();
        CreditCard card = cardRepository.save(new CreditCard(request, cardNumber,
                outcome.cardType(), outcome.creditLimitInr(), pinEncoder.encode(firstTimePin)));
        auditRepository.save(new CardAudit(card, CardEvent.CARD_ISSUED));
        log.info("Issued card id={} type={}", card.getId(), card.getCardType());

        // The only time the plain PIN leaves this class. Only its hash is stored.
        return new CardDecision(outcome.decision(), outcome.cardType(), outcome.creditLimitInr(),
                cardNumber, firstTimePin);
    }

    private String newCardNumber() {
        return Stream.generate(cardNumberGenerator::generate)
                .limit(MAX_NUMBER_TRIES)
                .filter(number -> !cardRepository.existsByCardNumber(number))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("Could not create a unique card number"));
    }
}
