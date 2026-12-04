package com.autoscheduler.repository;

import com.autoscheduler.model.Task;
import com.autoscheduler.model.TaskStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TaskRepository extends JpaRepository<Task, Long> {

    List<Task> findByOwnerUserId(Long ownerUserId);

    List<Task> findByOwnerUserIdAndStatusNot(Long ownerUserId, TaskStatus status);

    List<Task> findByOwnerUserIdAndStatus(Long ownerUserId, TaskStatus status);

    List<Task> findByOwnerUserIdAndMandatory(Long ownerUserId, boolean mandatory);
}