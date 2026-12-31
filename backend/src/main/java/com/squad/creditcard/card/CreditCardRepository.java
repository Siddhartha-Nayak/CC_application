package com.squad.creditcard.card;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

interface CreditCardRepository extends JpaRepository<CreditCard, Long> {
    boolean existsByCardNumber(String cardNumber);

    /** Locks the row, so attempts sent at the same time are counted one by one. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<CreditCard> findByCardNumber(String cardNumber);
}
