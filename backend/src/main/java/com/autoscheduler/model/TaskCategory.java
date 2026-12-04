package com.autoscheduler.model;

import jakarta.persistence.*;

@Entity
@Table(name = "task_categories")
public class TaskCategory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String name;

    @Column(name = "color_hex", nullable = false, length = 7)
    private String colorHex;

    @Column(name = "default_stress_per_hour", nullable = false)
    private int defaultStressPerHour;

    protected TaskCategory() {
    }

    public TaskCategory(String name, String colorHex, int defaultStressPerHour) {
        this.name = name;
        this.colorHex = colorHex;
        this.defaultStressPerHour = defaultStressPerHour;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getColorHex() {
        return colorHex;
    }

    public void setColorHex(String colorHex) {
        this.colorHex = colorHex;
    }

    public int getDefaultStressPerHour() {
        return defaultStressPerHour;
    }

    public void setDefaultStressPerHour(int defaultStressPerHour) {
        this.defaultStressPerHour = defaultStressPerHour;
    }
}