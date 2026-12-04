package com.autoscheduler.repository;

import com.autoscheduler.model.AppUser;
import com.autoscheduler.model.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {
    Optional<AppUser> findByUsername(String username);

    List<AppUser> findByCoordinatorId(Long coordinatorId);

    List<AppUser> findByRole(UserRole role);
}
