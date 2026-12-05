import { useCallback, useEffect, useState } from 'react';
import { ApiError, planningApi, scheduleApi } from '../api/client';
import type {
    BlockStatus,
    FixedCommitmentRequest,
    TaskCategoryDto,
    TaskDto,
    TaskRequest,
    TaskStatus,
    UpdateProfileRequest,
    WeeklyScheduleResponse,
} from '../types/models';
import { CommitmentFormModal } from './CommitmentFormModal';
import { DailyStressMeter } from './DailyStressMeter';
import { DayDetailPanel } from './DayDetailPanel';
import { ProfileSettingsModal } from './ProfileSettingsModal';
import { TaskBacklogPanel } from './TaskBacklogPanel';
import type { MandatoryFilter } from './TaskBacklogPanel';
import { TaskFormModal } from './TaskFormModal';
import { WeeklyCalendarGrid } from './WeeklyCalendarGrid';

interface UserWorkspaceProps {
    selectedWeek: string;
    onUnauthorized: () => void;
}

export function UserWorkspace({ selectedWeek, onUnauthorized }: UserWorkspaceProps) {
    const [schedule, setSchedule] = useState<WeeklyScheduleResponse | null>(null);
    const [categories, setCategories] = useState<TaskCategoryDto[]>([]);
    const [tasks, setTasks] = useState<TaskDto[]>([]);

    // Shared sibling state
    const [selectedDay, setSelectedDay] = useState<string>(selectedWeek);
    const [statusFilter, setStatusFilter] = useState<TaskStatus | 'ALL'>('ALL');
    const [categoryFilter, setCategoryFilter] = useState<number | null>(null);
    const [mandatoryFilter, setMandatoryFilter] = useState<MandatoryFilter>('ALL');

    // Modal state
    const [taskModalOpen, setTaskModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<TaskDto | null>(null);
    const [commitmentModalOpen, setCommitmentModalOpen] = useState(false);
    const [profileModalOpen, setProfileModalOpen] = useState(false);

    const [loadingSchedule, setLoadingSchedule] = useState(true);
    const [loadingTasks, setLoadingTasks] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [busyBlockId, setBusyBlockId] = useState<number | null>(null);
    const [busyTaskId, setBusyTaskId] = useState<number | null>(null);
    const [busyCommitmentId, setBusyCommitmentId] = useState<number | null>(null);
    const [errorBanner, setErrorBanner] = useState<string | null>(null);
    const [infoBanner, setInfoBanner] = useState<string | null>(null);

    const handleApiError = useCallback(
        (err: unknown, fallbackMessage: string) => {
            if (err instanceof ApiError) {
                if (err.status === 401) {
                    onUnauthorized();
                    return;
                }
                setErrorBanner(err.message);
            } else {
                setErrorBanner(fallbackMessage);
            }
        },
        [onUnauthorized]
    );

    useEffect(() => {
        setSelectedDay(selectedWeek);
    }, [selectedWeek]);

    useEffect(() => {
        let cancelled = false;
        planningApi
            .getCategories()
            .then((data) => {
                if (!cancelled) {
                    setCategories(data);
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    handleApiError(err, 'Unable to load task categories.');
                }
            });

        return () => {
            cancelled = true;
        };
    }, [handleApiError]);

    const loadSchedule = useCallback(async () => {
        setLoadingSchedule(true);
        try {
            const data = await scheduleApi.getWeeklySchedule(selectedWeek);
            setSchedule(data);
        } catch (err) {
            handleApiError(err, 'Unable to load weekly schedule.');
        } finally {
            setLoadingSchedule(false);
        }
    }, [selectedWeek, handleApiError]);

    const loadTasks = useCallback(async () => {
        setLoadingTasks(true);
        try {
            const data = await planningApi.getTasks({
                status: statusFilter === 'ALL' ? undefined : statusFilter,
                categoryId: categoryFilter ?? undefined,
                mandatory:
                    mandatoryFilter === 'ALL' ? undefined : mandatoryFilter === 'MANDATORY',
            });
            setTasks(data);
        } catch (err) {
            handleApiError(err, 'Unable to load task backlog.');
        } finally {
            setLoadingTasks(false);
        }
    }, [statusFilter, categoryFilter, mandatoryFilter, handleApiError]);

    useEffect(() => {
        void loadSchedule();
    }, [loadSchedule]);

    useEffect(() => {
        void loadTasks();
    }, [loadTasks]);

    async function handleGenerateSchedule() {
        setGenerating(true);
        setErrorBanner(null);
        setInfoBanner(null);
        try {
            const updatedSchedule = await scheduleApi.generateSchedule(selectedWeek);
            setSchedule(updatedSchedule);
            await loadTasks();

            const scheduledCount = updatedSchedule.lastRunLog?.scheduledTaskCount ?? 0;
            const unscheduledCount = updatedSchedule.unscheduledTasks.length;
            setInfoBanner(
                `Auto-schedule completed: ${scheduledCount} task(s) placed, ${unscheduledCount} remaining unscheduled.`
            );
        } catch (err) {
            handleApiError(err, 'Failed to generate weekly schedule.');
        } finally {
            setGenerating(false);
        }
    }

    async function handleUpdateBlockStatus(blockId: number, status: BlockStatus) {
        setBusyBlockId(blockId);
        setErrorBanner(null);
        try {
            await scheduleApi.updateBlockStatus(blockId, status);
            await Promise.all([loadSchedule(), loadTasks()]);
        } catch (err) {
            handleApiError(err, 'Failed to update scheduled block status.');
        } finally {
            setBusyBlockId(null);
        }
    }

    async function handleSaveTask(payload: TaskRequest) {
        setErrorBanner(null);
        setInfoBanner(null);
        try {
            if (editingTask) {
                await planningApi.updateTask(editingTask.id, payload);
                setInfoBanner('Task updated. Run Auto-Schedule to apply constraint changes.');
            } else {
                await planningApi.createTask(payload);
                setInfoBanner('Task created and added to your backlog.');
            }
            await Promise.all([loadSchedule(), loadTasks()]);
        } catch (err) {
            if (err instanceof ApiError && err.status === 401) {
                onUnauthorized();
                return;
            }
            throw err;
        }
    }

    async function handleDeleteTask(taskId: number) {
        setBusyTaskId(taskId);
        setErrorBanner(null);
        setInfoBanner(null);
        try {
            await planningApi.deleteTask(taskId);
            await Promise.all([loadSchedule(), loadTasks()]);
            setInfoBanner('Task deleted.');
        } catch (err) {
            handleApiError(err, 'Failed to delete task.');
        } finally {
            setBusyTaskId(null);
        }
    }

    async function handleCreateCommitment(payload: FixedCommitmentRequest) {
        setErrorBanner(null);
        setInfoBanner(null);
        try {
            await planningApi.createCommitment(payload);
            await loadSchedule();
            setInfoBanner('Fixed commitment added to your calendar.');
        } catch (err) {
            if (err instanceof ApiError && err.status === 401) {
                onUnauthorized();
                return;
            }
            throw err;
        }
    }

    async function handleDeleteCommitment(commitmentId: number) {
        setBusyCommitmentId(commitmentId);
        setErrorBanner(null);
        setInfoBanner(null);
        try {
            await planningApi.deleteCommitment(commitmentId);
            await loadSchedule();
            setInfoBanner('Fixed commitment series deleted.');
        } catch (err) {
            handleApiError(err, 'Failed to delete fixed commitment.');
        } finally {
            setBusyCommitmentId(null);
        }
    }

    async function handleSaveProfile(payload: UpdateProfileRequest) {
        setErrorBanner(null);
        setInfoBanner(null);
        try {
            await planningApi.updateProfile(payload);
            await loadSchedule();
            setInfoBanner('Stress profile updated. Daily meters now reflect the new budget.');
        } catch (err) {
            if (err instanceof ApiError && err.status === 401) {
                onUnauthorized();
                return;
            }
            throw err;
        }
    }

    function openNewTaskModal() {
        setEditingTask(null);
        setTaskModalOpen(true);
    }

    function openEditTaskModal(task: TaskDto) {
        setEditingTask(task);
        setTaskModalOpen(true);
    }

    const selectedDaySummary = schedule?.dailyStressSummaries.find((d) => d.date === selectedDay);

    return (
        <main className="page-container">
            <div className="workspace-header">
                <div className="workspace-heading">
                    <h2>Weekly Study Planner</h2>
                    {schedule && (
                        <p className="workspace-meta">
                            Daily Stress Budget: <strong>{schedule.profile.dailyStressBudget}</strong> · Active
                            hours:{' '}
                            <strong>
                                {String(schedule.profile.dayStartHour).padStart(2, '0')}:00–
                                {String(schedule.profile.dayEndHour).padStart(2, '0')}:00
                            </strong>{' '}
                            · Break: <strong>{schedule.profile.breakMinutesBetweenBlocks} min</strong>
                        </p>
                    )}
                </div>

                <div className="workspace-actions">
                    <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={categories.length === 0}
                        onClick={openNewTaskModal}
                    >
                        + New Task
                    </button>
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => setCommitmentModalOpen(true)}
                    >
                        + Fixed Commitment
                    </button>
                    <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={!schedule}
                        onClick={() => setProfileModalOpen(true)}
                    >
                        Stress Profile
                    </button>
                    <button
                        type="button"
                        className="btn btn-primary"
                        disabled={generating || loadingSchedule}
                        onClick={() => void handleGenerateSchedule()}
                    >
                        {generating ? 'Scheduling...' : 'Auto-Schedule Week'}
                    </button>
                </div>
            </div>

            {errorBanner && (
                <div className="alert alert-error" role="alert">
                    {errorBanner}
                </div>
            )}

            {infoBanner && (
                <div className="alert alert-info" role="status">
                    {infoBanner}
                </div>
            )}

            {loadingSchedule && !schedule ? (
                <div className="center-state">Loading weekly schedule...</div>
            ) : (
                schedule && (
                    <>
                        <DailyStressMeter
                            summaries={schedule.dailyStressSummaries}
                            selectedDay={selectedDay}
                            onSelectDay={setSelectedDay}
                        />

                        <div className="workspace-main-grid">
                            <WeeklyCalendarGrid
                                dailySummaries={schedule.dailyStressSummaries}
                                commitmentInstances={schedule.commitmentInstances}
                                scheduledBlocks={schedule.scheduledBlocks}
                                selectedDay={selectedDay}
                                highlightedCategoryId={categoryFilter}
                                busyBlockId={busyBlockId}
                                onSelectDay={setSelectedDay}
                                onUpdateBlockStatus={(blockId, status) => void handleUpdateBlockStatus(blockId, status)}
                            />

                            <DayDetailPanel
                                selectedDay={selectedDay}
                                daySummary={selectedDaySummary}
                                commitments={schedule.commitmentInstances}
                                blocks={schedule.scheduledBlocks}
                                unscheduledTasks={schedule.unscheduledTasks}
                                busyBlockId={busyBlockId}
                                busyCommitmentId={busyCommitmentId}
                                onUpdateBlockStatus={(blockId, status) => void handleUpdateBlockStatus(blockId, status)}
                                onDeleteCommitment={(id) => void handleDeleteCommitment(id)}
                            />
                        </div>
                    </>
                )
            )}

            <TaskBacklogPanel
                tasks={tasks}
                categories={categories}
                statusFilter={statusFilter}
                categoryFilter={categoryFilter}
                mandatoryFilter={mandatoryFilter}
                loading={loadingTasks}
                busyTaskId={busyTaskId}
                onStatusFilterChange={setStatusFilter}
                onCategoryFilterChange={setCategoryFilter}
                onMandatoryFilterChange={setMandatoryFilter}
                onDeleteTask={(taskId) => void handleDeleteTask(taskId)}
                onEditTask={openEditTaskModal}
            />

            {taskModalOpen && categories.length > 0 && (
                <TaskFormModal
                    categories={categories}
                    initialTask={editingTask}
                    onClose={() => {
                        setTaskModalOpen(false);
                        setEditingTask(null);
                    }}
                    onSubmit={handleSaveTask}
                />
            )}

            {commitmentModalOpen && (
                <CommitmentFormModal
                    defaultStartDate={selectedWeek}
                    onClose={() => setCommitmentModalOpen(false)}
                    onSubmit={handleCreateCommitment}
                />
            )}

            {profileModalOpen && schedule && (
                <ProfileSettingsModal
                    profile={schedule.profile}
                    onClose={() => setProfileModalOpen(false)}
                    onSubmit={handleSaveProfile}
                />
            )}
        </main>
    );
}