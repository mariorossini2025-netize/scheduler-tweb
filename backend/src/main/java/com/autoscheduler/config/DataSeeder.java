package com.autoscheduler.config;

import com.autoscheduler.model.*;
import com.autoscheduler.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.TemporalAdjusters;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private final AppUserRepository appUserRepository;
    private final SchedulingProfileRepository profileRepository;
    private final TaskCategoryRepository categoryRepository;
    private final FixedCommitmentRepository commitmentRepository;
    private final TaskRepository taskRepository;

    public DataSeeder(
            AppUserRepository appUserRepository,
            SchedulingProfileRepository profileRepository,
            TaskCategoryRepository categoryRepository,
            FixedCommitmentRepository commitmentRepository,
            TaskRepository taskRepository
    ) {
        this.appUserRepository = appUserRepository;
        this.profileRepository = profileRepository;
        this.categoryRepository = categoryRepository;
        this.commitmentRepository = commitmentRepository;
        this.taskRepository = taskRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (appUserRepository.count() > 0) {
            return;
        }

        // 1. Predefined demo accounts (no frontend registration required)
        AppUser coordinator = appUserRepository.save(new AppUser(
                "coordinator1",
                "coord123",
                "Prof. Marco Ferri",
                UserRole.COORDINATOR,
                null
        ));

        AppUser student1 = appUserRepository.save(new AppUser(
                "student1",
                "stud123",
                "Luca Bianchi",
                UserRole.USER,
                coordinator
        ));

        AppUser student2 = appUserRepository.save(new AppUser(
                "student2",
                "stud123",
                "Giulia Rossi",
                UserRole.USER,
                coordinator
        ));

        // 2. Scheduling profiles
        profileRepository.saveAll(List.of(
                new SchedulingProfile(coordinator, 110, 8, 20, 15),
                new SchedulingProfile(student1, 100, 8, 22, 15),
                new SchedulingProfile(student2, 85, 9, 21, 15)
        ));

        // 3. Task categories
        TaskCategory study = categoryRepository.save(new TaskCategory("Study", "#2563EB", 18));
        TaskCategory project = categoryRepository.save(new TaskCategory("Project", "#7C3AED", 22));
        TaskCategory personal = categoryRepository.save(new TaskCategory("Personal", "#059669", 8));
        TaskCategory tutoring = categoryRepository.save(new TaskCategory("Tutoring", "#D97706", 15));

        LocalDate currentMonday = LocalDate.now().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate semesterStart = currentMonday.minusWeeks(2);
        LocalDate semesterEnd = currentMonday.plusWeeks(10);

        // 4. Fixed commitments for student1 (personal lectures + mandatory coordinator events)
        commitmentRepository.saveAll(List.of(
                new FixedCommitment(
                        student1, student1,
                        "Web Technologies Lecture",
                        "Regular university lectures in Room A",
                        semesterStart, semesterEnd,
                        "MONDAY,WEDNESDAY",
                        LocalTime.of(9, 0), LocalTime.of(11, 0),
                        15, false
                ),
                new FixedCommitment(
                        student1, student1,
                        "Computer Networks Lecture",
                        "Weekly theory and routing exercises",
                        semesterStart, semesterEnd,
                        "TUESDAY,THURSDAY",
                        LocalTime.of(10, 0), LocalTime.of(12, 0),
                        16, false
                ),
                new FixedCommitment(
                        student1, student1,
                        "Gym Session",
                        "Personal workout and recovery",
                        semesterStart, semesterEnd,
                        "TUESDAY,THURSDAY",
                        LocalTime.of(18, 30), LocalTime.of(20, 0),
                        6, false
                ),
                new FixedCommitment(
                        student1, coordinator,
                        "Mandatory Project Tutoring",
                        "Weekly milestone check with course tutor",
                        semesterStart, semesterEnd,
                        "FRIDAY",
                        LocalTime.of(10, 0), LocalTime.of(11, 30),
                        14, true
                )
        ));

        // Fixed commitments for student2
        commitmentRepository.saveAll(List.of(
                new FixedCommitment(
                        student2, student2,
                        "Database Systems Lab",
                        "SQL and transaction lab sessions",
                        semesterStart, semesterEnd,
                        "MONDAY,THURSDAY",
                        LocalTime.of(14, 0), LocalTime.of(16, 0),
                        16, false
                ),
                new FixedCommitment(
                        student2, coordinator,
                        "Mandatory Thesis Check-in",
                        "Progress review with tutor",
                        semesterStart, semesterEnd,
                        "WEDNESDAY",
                        LocalTime.of(11, 0), LocalTime.of(12, 0),
                        15, true
                )
        ));

        // 5. Tasks for student1 (mix of mandatory coordinator tasks and personal tasks)
        taskRepository.saveAll(List.of(
                new Task(
                        student1, coordinator, project,
                        "Submit Vision & Ideation Draft",
                        "Deliver updated project scope documents before tutor review",
                        90, 20, 5,
                        currentMonday.plusDays(4),
                        PreferredTimeSlot.MORNING,
                        "MONDAY,TUESDAY,WEDNESDAY,THURSDAY,FRIDAY",
                        TaskStatus.PENDING, true
                ),
                new Task(
                        student1, student1, study,
                        "Review REST & HTTP Status Codes",
                        "Prepare notes on REST principles, 401/403/404, and CORS",
                        120, 18, 4,
                        currentMonday.plusDays(5),
                        PreferredTimeSlot.AFTERNOON,
                        "MONDAY,TUESDAY,WEDNESDAY,THURSDAY,FRIDAY",
                        TaskStatus.PENDING, false
                ),
                new Task(
                        student1, student1, project,
                        "Implement Heuristic Scheduler Unit Tests",
                        "Verify stress budget boundaries and slot preferences",
                        150, 24, 5,
                        currentMonday.plusDays(6),
                        PreferredTimeSlot.AFTERNOON,
                        "MONDAY,WEDNESDAY,FRIDAY,SATURDAY",
                        TaskStatus.PENDING, false
                ),
                new Task(
                        student1, student1, study,
                        "TCP Congestion Control Exercises",
                        "Solve past exam problems on slow start and AIMD",
                        90, 20, 3,
                        currentMonday.plusDays(10),
                        PreferredTimeSlot.MORNING,
                        "TUESDAY,THURSDAY,SATURDAY",
                        TaskStatus.PENDING, false
                ),
                new Task(
                        student1, student1, personal,
                        "Weekly Grocery & Meal Prep",
                        "Plan groceries and prep lunches for lecture days",
                        60, 8, 2,
                        null,
                        PreferredTimeSlot.EVENING,
                        "MONDAY,WEDNESDAY,FRIDAY,SUNDAY",
                        TaskStatus.PENDING, false
                ),
                new Task(
                        student1, student1, tutoring,
                        "Prepare Questions for Friday Tutoring",
                        "List backend architecture doubts before mandatory check-in",
                        45, 12, 4,
                        currentMonday.plusDays(4),
                        PreferredTimeSlot.EVENING,
                        "WEDNESDAY,THURSDAY",
                        TaskStatus.PENDING, false
                )
        ));

        // Tasks for student2
        taskRepository.saveAll(List.of(
                new Task(
                        student2, coordinator, tutoring,
                        "Mandatory Literature Review Summary",
                        "Write 2-page summary for Wednesday check-in",
                        120, 20, 5,
                        currentMonday.plusDays(3),
                        PreferredTimeSlot.MORNING,
                        "MONDAY,TUESDAY,WEDNESDAY",
                        TaskStatus.PENDING, true
                ),
                new Task(
                        student2, student2, study,
                        "SQL Indexing Practice",
                        "Compare B-Tree vs Hash indexes on sample queries",
                        90, 18, 4,
                        currentMonday.plusDays(5),
                        PreferredTimeSlot.AFTERNOON,
                        "TUESDAY,THURSDAY,FRIDAY",
                        TaskStatus.PENDING, false
                ),
                new Task(
                        student2, student2, personal,
                        "Organize Exam Notes",
                        "Clean up slides and PDF folders",
                        60, 10, 2,
                        null,
                        PreferredTimeSlot.EVENING,
                        "MONDAY,TUESDAY,WEDNESDAY,THURSDAY,FRIDAY,SATURDAY,SUNDAY",
                        TaskStatus.PENDING, false
                )
        ));
    }
}