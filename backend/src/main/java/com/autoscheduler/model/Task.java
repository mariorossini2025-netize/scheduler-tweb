package com.autoscheduler.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "tasks")
public class Task {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_user_id", nullable = false)
    private AppUser ownerUser;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by_id", nullable = false)
    private AppUser createdBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id", nullable = false)
    private TaskCategory category;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(length = 500)
    private String description;

    @Column(name = "estimated_minutes", nullable = false)
    private int estimatedMinutes;

    @Column(name = "stress_per_hour", nullable = false)
    private int stressPerHour;

    // Priority scale from 1 (low) to 5 (critical)
    @Column(nullable = false)
    private int importance;

    @Column
    private LocalDate deadline;

    @Enumerated(EnumType.STRING)
    @Column(name = "preferred_time_slot", nullable = false, length = 20)
    private PreferredTimeSlot preferredTimeSlot;

    // Comma-separated DayOfWeek names, e.g. "MONDAY,TUESDAY,THURSDAY"
    @Column(name = "allowed_days", nullable = false, length = 100)
    private String allowedDays;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TaskStatus status;

    @Column(nullable = false)
    private boolean mandatory;

    protected Task() {
    }

    public Task(
            AppUser ownerUser,
            AppUser createdBy,
            TaskCategory category,
            String title,
            String description,
            int estimatedMinutes,
            int stressPerHour,
            int importance,
            LocalDate deadline,
            PreferredTimeSlot preferredTimeSlot,
            String allowedDays,
            TaskStatus status,
            boolean mandatory
    ) {
        this.ownerUser = ownerUser;
        this.createdBy = createdBy;
        this.category = category;
        this.title = title;
        this.description = description;
        this.estimatedMinutes = estimatedMinutes;
        this.stressPerHour = stressPerHour;
        this.importance = importance;
        this.deadline = deadline;
        this.preferredTimeSlot = preferredTimeSlot;
        this.allowedDays = allowedDays;
        this.status = status;
        this.mandatory = mandatory;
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

    public AppUser getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(AppUser createdBy) {
        this.createdBy = createdBy;
    }

    public TaskCategory getCategory() {
        return category;
    }

    public void setCategory(TaskCategory category) {
        this.category = category;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public int getEstimatedMinutes() {
        return estimatedMinutes;
    }

    public void setEstimatedMinutes(int estimatedMinutes) {
        this.estimatedMinutes = estimatedMinutes;
    }

    public int getStressPerHour() {
        return stressPerHour;
    }

    public void setStressPerHour(int stressPerHour) {
        this.stressPerHour = stressPerHour;
    }

    public int getImportance() {
        return importance;
    }

    public void setImportance(int importance) {
        this.importance = importance;
    }

    public LocalDate getDeadline() {
        return deadline;
    }

    public void setDeadline(LocalDate deadline) {
        this.deadline = deadline;
    }

    public PreferredTimeSlot getPreferredTimeSlot() {
        return preferredTimeSlot;
    }

    public void setPreferredTimeSlot(PreferredTimeSlot preferredTimeSlot) {
        this.preferredTimeSlot = preferredTimeSlot;
    }

    public String getAllowedDays() {
        return allowedDays;
    }

    public void setAllowedDays(String allowedDays) {
        this.allowedDays = allowedDays;
    }

    public TaskStatus getStatus() {
        return status;
    }

    public void setStatus(TaskStatus status) {
        this.status = status;
    }

    public boolean isMandatory() {
        return mandatory;
    }

    public void setMandatory(boolean mandatory) {
        this.mandatory = mandatory;
    }
}