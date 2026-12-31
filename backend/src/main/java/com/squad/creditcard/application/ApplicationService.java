package com.squad.creditcard.application;

import com.squad.creditcard.card.CardDecision;
import com.squad.creditcard.card.CardDecisionService;
import com.squad.creditcard.card.CardRequest;
import com.squad.creditcard.card.Decision;
import com.squad.creditcard.common.BusinessException;
import com.squad.creditcard.rating.RatingService;
import com.squad.creditcard.rating.ScoreRequest;
import java.util.Locale;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ApplicationService {

    private static final Logger log = LoggerFactory.getLogger(ApplicationService.class);

    private final CustomerRepository customerRepository;
    private final CardApplicationRepository applicationRepository;
    private final RatingService ratingService;
    private final CardDecisionService cardDecisionService;

    public ApplicationService(CustomerRepository customerRepository,
                              CardApplicationRepository applicationRepository,
                              RatingService ratingService,
                              CardDecisionService cardDecisionService) {
        this.customerRepository = customerRepository;
        this.applicationRepository = applicationRepository;
        this.ratingService = ratingService;
        this.cardDecisionService = cardDecisionService;
    }

    @Transactional
    public ApplicationResponse apply(ApplicationRequest request) {
        String normalizedDocumentNumber = request.documentNumber().trim().toUpperCase(Locale.ROOT);
        if (!request.documentType().matches(normalizedDocumentNumber)) {
            throw BusinessException.invalidField("documentNumber",
                    "Document number does not match the selected document type.");
        }

        if (applicationRepository.existsByCustomerDocumentTypeAndCustomerDocumentNumberAndStatus(
                request.documentType(), normalizedDocumentNumber, Decision.APPROVED)) {
            throw new BusinessException(HttpStatus.CONFLICT, "DUPLICATE_APPLICATION",
                    "An approved application already exists for this document.");
        }

        Customer customer = customerRepository
                .findByDocumentTypeAndDocumentNumber(request.documentType(), normalizedDocumentNumber)
                .map(existing -> {
                    existing.updateDetails(
                            request.fullName().trim(),
                            request.dateOfBirth(),
                            request.email().trim(),
                            request.phone().trim());
                    return existing;
                })
                .orElseGet(() -> new Customer(
                        request.fullName().trim(),
                        request.dateOfBirth(),
                        request.email().trim(),
                        request.phone().trim(),
                        request.documentType(),
                        normalizedDocumentNumber));
        customer = customerRepository.save(customer);

        int score = ratingService.getScore(new ScoreRequest(
                request.documentType(),
                normalizedDocumentNumber,
                request.annualSalaryUsd(),
                request.existingCardCount()));

        UUID applicationId = UUID.randomUUID();
        CardDecision cardDecision = cardDecisionService.decide(new CardRequest(
                applicationId,
                request.documentType(),
                normalizedDocumentNumber,
                score));

        CardApplication application = new CardApplication(
                applicationId,
                customer,
                request.employmentType(),
                request.employerName().trim(),
                request.annualSalaryUsd(),
                request.existingCardCount(),
                score,
                cardDecision.decision());
        applicationRepository.save(application);

        log.info("Processed application id={} score={} status={}",
                applicationId, score, cardDecision.decision());

        return ApplicationResponse.from(application, cardDecision);
    }
}
