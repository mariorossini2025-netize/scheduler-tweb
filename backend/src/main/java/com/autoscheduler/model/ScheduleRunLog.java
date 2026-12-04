package com.autoscheduler.model;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "schedule_run_logs")
public class ScheduleRunLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_user_id", nullable = false)
    private AppUser ownerUser;

    @Column(name = "week_start_date", nullable = false)
    private LocalDate weekStartDate;

    @Column(name = "executed_at", nullable = false)
    private LocalDateTime executedAt;

    @Column(name = "scheduled_task_count", nullable = false)
    private int scheduledTaskCount;

    @Column(name = "unscheduled_task_count", nullable = false)
    private int unscheduledTaskCount;

    @Column(name = "total_stress_assigned", nullable = false)
    private int totalStressAssigned;

    protected ScheduleRunLog() {
    }

    public ScheduleRunLog(
            AppUser ownerUser,
            LocalDate weekStartDate,
            LocalDateTime executedAt,
            int scheduledTaskCount,
            int unscheduledTaskCount,
            int totalStressAssigned
    ) {
        this.ownerUser = ownerUser;
        this.weekStartDate = weekStartDate;
        this.executedAt = executedAt;
        this.scheduledTaskCount = scheduledTaskCount;
        this.unscheduledTaskCount = unscheduledTaskCount;
        this.totalStressAssigned = totalStressAssigned;
    }

    public Long getId() {
        return id;
    }

    public AppUser getOwnerUser() {
        return ownerUser;
    }

    public void setOwnerUser(AppUser ownerUser) {
        this.ownerUser = ownerUser;
    }

    public LocalDate getWeekStartDate() {
        return weekStartDate;
    }

    public void setWeekStartDate(LocalDate weekStartDate) {
        this.weekStartDate = weekStartDate;
    }

    public LocalDateTime getExecutedAt() {
        return executedAt;
    }

    public void setExecutedAt(LocalDateTime executedAt) {
        this.executedAt = executedAt;
    }

    public int getScheduledTaskCount() {
        return scheduledTaskCount;
    }

    public void setScheduledTaskCount(int scheduledTaskCount) {
        this.scheduledTaskCount = scheduledTaskCount;
    }

    public int getUnscheduledTaskCount() {
        return unscheduledTaskCount;
    }

    public void setUnscheduledTaskCount(int unscheduledTaskCount) {
        this.unscheduledTaskCount = unscheduledTaskCount;
    }

    public int getTotalStressAssigned() {
        return totalStressAssigned;
    }

    public void setTotalStressAssigned(int totalStressAssigned) {
        this.totalStressAssigned = totalStressAssigned;
    }
}