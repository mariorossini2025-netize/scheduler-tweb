package com.autoscheduler.repository;

import com.autoscheduler.model.ScheduleRunLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ScheduleRunLogRepository extends JpaRepository<ScheduleRunLog, Long> {

    List<ScheduleRunLog> findTop10ByOwnerUserIdOrderByExecutedAtDesc(Long ownerUserId);
}