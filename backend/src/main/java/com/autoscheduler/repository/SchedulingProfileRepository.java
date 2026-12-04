package com.autoscheduler.repository;

import com.autoscheduler.model.SchedulingProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface SchedulingProfileRepository extends JpaRepository<SchedulingProfile, Long> {
    Optional<SchedulingProfile> findByUserId(Long userId);
}
