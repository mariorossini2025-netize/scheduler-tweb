package com.autoscheduler.repository;

import com.autoscheduler.model.BlockStatus;
import com.autoscheduler.model.ScheduledBlock;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface ScheduledBlockRepository extends JpaRepository<ScheduledBlock, Long> {

    List<ScheduledBlock> findByOwnerUserIdAndDateBetweenOrderByDateAscStartTimeAsc(
            Long ownerUserId,
            LocalDate startDate,
            LocalDate endDate
    );

    List<ScheduledBlock> findByOwnerUserIdAndDateBetweenAndStatus(
            Long ownerUserId,
            LocalDate startDate,
            LocalDate endDate,
            BlockStatus status
    );

    void deleteByOwnerUserIdAndDateBetweenAndStatus(
            Long ownerUserId,
            LocalDate startDate,
            LocalDate endDate,
            BlockStatus status
    );

    List<ScheduledBlock> findByTaskId(Long taskId);

    void deleteByTaskId(Long taskId);
}