export type UserRole = 'USER' | 'COORDINATOR';
export type PreferredTimeSlot = 'MORNING' | 'AFTERNOON' | 'EVENING' | 'ANY';
export type TaskStatus = 'PENDING' | 'SCHEDULED' | 'COMPLETED';
export type BlockStatus = 'PLANNED' | 'COMPLETED' | 'SKIPPED';

export type DayOfWeek =
    | 'MONDAY'
    | 'TUESDAY'
    | 'WEDNESDAY'
    | 'THURSDAY'
    | 'FRIDAY'
    | 'SATURDAY'
    | 'SUNDAY';

export interface ApiErrorResponse {
    status: number;
    error: string;
    message: string;
    fieldErrors: Record<string, string>;
    timestamp: string;
}

export interface LoginRequest {
    username: string;
    password: string;
}

export interface UserSummaryDto {
    id: number;
    username: string;
    fullName: string;
    role: UserRole;
    coordinatorId: number | null;
}

export interface LoginResponse {
    token: string;
    user: UserSummaryDto;
}

export interface TaskCategoryDto {
    id: number;
    name: string;
    colorHex: string;
    defaultStressPerHour: number;
}

export interface SchedulingProfileDto {
    id: number;
    userId: number;
    dailyStressBudget: number;
    dayStartHour: number;
    dayEndHour: number;
    breakMinutesBetweenBlocks: number;
}

export interface UpdateProfileRequest {
    dailyStressBudget: number;
    dayStartHour: number;
    dayEndHour: number;
    breakMinutesBetweenBlocks: number;
}

export interface TaskDto {
    id: number;
    ownerUserId: number;
    createdById: number;
    createdByName: string;
    categoryId: number;
    categoryName: string;
    categoryColorHex: string;
    title: string;
    description: string;
    estimatedMinutes: number;
    stressPerHour: number;
    totalStress: number;
    importance: number;
    deadline: string | null;
    preferredTimeSlot: PreferredTimeSlot;
    allowedDays: DayOfWeek[];
    status: TaskStatus;
    mandatory: boolean;
}

export interface TaskRequest {
    categoryId: number;
    title: string;
    description: string;
    estimatedMinutes: number;
    stressPerHour: number;
    importance: number;
    deadline: string | null;
    preferredTimeSlot: PreferredTimeSlot;
    allowedDays: DayOfWeek[];
    status?: TaskStatus;
}

export interface FixedCommitmentDto {
    id: number;
    ownerUserId: number;
    createdById: number;
    createdByName: string;
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    daysOfWeek: DayOfWeek[];
    startTime: string;
    endTime: string;
    stressPerHour: number;
    sessionStress: number;
    mandatory: boolean;
}

export interface FixedCommitmentRequest {
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    daysOfWeek: DayOfWeek[];
    startTime: string;
    endTime: string;
    stressPerHour: number;
}

export interface FixedCommitmentInstanceDto {
    commitmentId: number;
    title: string;
    description: string;
    date: string;
    startTime: string;
    endTime: string;
    stressLoad: number;
    mandatory: boolean;
    createdByName: string;
}

export interface ScheduledBlockDto {
    id: number;
    taskId: number;
    taskTitle: string;
    categoryId: number;
    categoryName: string;
    categoryColorHex: string;
    date: string;
    startTime: string;
    endTime: string;
    stressLoad: number;
    status: BlockStatus;
    mandatory: boolean;
    importance: number;
}

export interface DailyStressSummaryDto {
    date: string;
    dayOfWeek: DayOfWeek;
    fixedStress: number;
    scheduledStress: number;
    totalStress: number;
    budget: number;
    overloaded: boolean;
}

export interface UnscheduledTaskDto {
    task: TaskDto;
    reason: string;
}

export interface ScheduleRunLogDto {
    id: number;
    weekStartDate: string;
    executedAt: string;
    scheduledTaskCount: number;
    unscheduledTaskCount: number;
    totalStressAssigned: number;
}

export interface WeeklyScheduleResponse {
    weekStart: string;
    weekEnd: string;
    profile: SchedulingProfileDto;
    commitmentInstances: FixedCommitmentInstanceDto[];
    scheduledBlocks: ScheduledBlockDto[];
    dailyStressSummaries: DailyStressSummaryDto[];
    unscheduledTasks: UnscheduledTaskDto[];
    lastRunLog: ScheduleRunLogDto | null;
}

export interface SupervisedUserOverviewDto {
    id: number;
    username: string;
    fullName: string;
    dailyStressBudget: number;
    pendingTaskCount: number;
    scheduledTaskCount: number;
    completedTaskCount: number;
    mandatoryItemCount: number;
    weeklyTotalStress: number;
    maxDailyStress: number;
    hasOverloadedDay: boolean;
}