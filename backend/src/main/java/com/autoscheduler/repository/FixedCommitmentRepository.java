package com.autoscheduler.repository;

import com.autoscheduler.model.FixedCommitment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface FixedCommitmentRepository extends JpaRepository<FixedCommitment, Long> {

    List<FixedCommitment> findByOwnerUserId(Long ownerUserId);

    // Finds all commitments whose [startDate, endDate] overlaps [weekStart, weekEnd]
    List<FixedCommitment> findByOwnerUserIdAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
            Long ownerUserId,
            LocalDate weekEnd,
            LocalDate weekStart
    );

    List<FixedCommitment> findByCreatedByIdAndMandatoryTrue(Long createdById);
}