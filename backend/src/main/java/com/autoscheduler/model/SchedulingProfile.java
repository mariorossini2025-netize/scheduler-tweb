package com.autoscheduler.model;

import jakarta.persistence.*;

@Entity
@Table(name = "scheduling_profiles")
public class SchedulingProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private AppUser user;

    @Column(name = "daily_stress_budget", nullable = false)
    private int dailyStressBudget;

    @Column(name = "day_start_hour", nullable = false)
    private int dayStartHour;

    @Column(name = "day_end_hour", nullable = false)
    private int dayEndHour;

    @Column(name = "break_minutes_between_blocks", nullable = false)
    private int breakMinutesBetweenBlocks;

    protected SchedulingProfile() {
    }

    public SchedulingProfile(AppUser user, int dailyStressBudget, int dayStartHour, int dayEndHour, int breakMinutesBetweenBlocks) {
        this.user = user;
        this.dailyStressBudget = dailyStressBudget;
        this.dayStartHour = dayStartHour;
        this.dayEndHour = dayEndHour;
        this.breakMinutesBetweenBlocks = breakMinutesBetweenBlocks;
    }

    public Long getId() {
        return id;
    }

    public AppUser getUser() {
        return user;
    }

    public void setUser(AppUser user) {
        this.user = user;
    }

    public int getDailyStressBudget() {
        return dailyStressBudget;
    }

    public void setDailyStressBudget(int dailyStressBudget) {
        this.dailyStressBudget = dailyStressBudget;
    }

    public int getDayStartHour() {
        return dayStartHour;
    }

    public void setDayStartHour(int dayStartHour) {
        this.dayStartHour = dayStartHour;
    }

    public int getDayEndHour() {
        return dayEndHour;
    }

    public void setDayEndHour(int dayEndHour) {
        this.dayEndHour = dayEndHour;
    }

    public int getBreakMinutesBetweenBlocks() {
        return breakMinutesBetweenBlocks;
    }

    public void setBreakMinutesBetweenBlocks(int breakMinutesBetweenBlocks) {
        this.breakMinutesBetweenBlocks = breakMinutesBetweenBlocks;
    }
}