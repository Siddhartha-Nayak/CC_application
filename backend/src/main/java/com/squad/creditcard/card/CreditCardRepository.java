package com.squad.creditcard.card;

import org.springframework.data.jpa.repository.JpaRepository;

interface CreditCardRepository extends JpaRepository<CreditCard, Long> {
    boolean existsByCardNumber(String cardNumber);
}
