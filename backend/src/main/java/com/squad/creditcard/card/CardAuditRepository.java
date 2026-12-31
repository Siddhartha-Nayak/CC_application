package com.squad.creditcard.card;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

interface CardAuditRepository extends JpaRepository<CardAudit, Long> {
    List<CardAudit> findByCardIdOrderById(Long cardId);
}
