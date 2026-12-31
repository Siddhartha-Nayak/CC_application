package com.squad.creditcard.application;

import com.squad.creditcard.common.DocumentType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

interface CustomerRepository extends JpaRepository<Customer, Long> {
    Optional<Customer> findByDocumentTypeAndDocumentNumber(DocumentType documentType, String documentNumber);
}
