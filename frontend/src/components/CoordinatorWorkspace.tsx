import { useCallback, useEffect, useState } from 'react';
import { ApiError, coordinatorApi, planningApi } from '../api/client';
import type {
    FixedCommitmentRequest,
    SupervisedUserOverviewDto,
    TaskCategoryDto,
    TaskRequest,
    WeeklyScheduleResponse,
} from '../types/models';
import { CommitmentFormModal } from './CommitmentFormModal';
import { DailyStressMeter } from './DailyStressMeter';
import { DayDetailPanel } from './DayDetailPanel';
import { SupervisedUserList } from './SupervisedUserList';
import { TaskFormModal } from './TaskFormModal';
import { WeeklyCalendarGrid } from './WeeklyCalendarGrid';

interface CoordinatorWorkspaceProps {
    selectedWeek: string;
    onUnauthorized: () => void;
}

export function CoordinatorWorkspace({
                                         selectedWeek,
                                         onUnauthorized,
                                     }: CoordinatorWorkspaceProps) {
    const [students, setStudents] = useState<SupervisedUserOverviewDto[]>([]);
    const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
    const [studentSchedule, setStudentSchedule] = useState<WeeklyScheduleResponse | null>(null);
    const [categories, setCategories] = useState<TaskCategoryDto[]>([]);

    const [selectedDay, setSelectedDay] = useState<string>(selectedWeek);
    const [taskModalOpen, setTaskModalOpen] = useState(false);
    const [commitmentModalOpen, setCommitmentModalOpen] = useState(false);

    const [loadingUsers, setLoadingUsers] = useState(true);
    const [loadingSchedule, setLoadingSchedule] = useState(false);
    const [generating, setGenerating] = useState(false);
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

    // Load categories once for the mandatory task form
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

    const loadSupervisedUsers = useCallback(async () => {
        setLoadingUsers(true);
        try {
            const data = await coordinatorApi.getSupervisedUsers(selectedWeek);
            setStudents(data);
            setSelectedStudentId((prev) =>
                prev !== null && data.some((s) => s.id === prev) ? prev : (data[0]?.id ?? null)
            );
        } catch (err) {
            handleApiError(err, 'Unable to load supervised students.');
        } finally {
            setLoadingUsers(false);
        }
    }, [selectedWeek, handleApiError]);

    const loadSelectedStudentSchedule = useCallback(
        async (studentId: number) => {
            setLoadingSchedule(true);
            try {
                const data = await coordinatorApi.getUserSchedule(studentId, selectedWeek);
                setStudentSchedule(data);
            } catch (err) {
                handleApiError(err, 'Unable to load student weekly schedule.');
            } finally {
                setLoadingSchedule(false);
            }
        },
        [selectedWeek, handleApiError]
    );

    useEffect(() => {
        void loadSupervisedUsers();
    }, [loadSupervisedUsers]);

    useEffect(() => {
        if (selectedStudentId === null) {
            setStudentSchedule(null);
            return;
        }
        void loadSelectedStudentSchedule(selectedStudentId);
    }, [selectedStudentId, loadSelectedStudentSchedule]);

    async function handleAssignMandatoryTask(payload: TaskRequest) {
        if (selectedStudentId === null) {
            return;
        }
        setErrorBanner(null);
        setInfoBanner(null);
        try {
            await coordinatorApi.assignMandatoryTask(selectedStudentId, payload);
            await Promise.all([loadSelectedStudentSchedule(selectedStudentId), loadSupervisedUsers()]);
            setInfoBanner(
                'Mandatory task assigned. Re-run the student schedule to place it into the weekly grid.'
            );
        } catch (err) {
            if (err instanceof ApiError && err.status === 401) {
                onUnauthorized();
                return;
            }
            throw err;
        }
    }

    async function handleAssignMandatoryCommitment(payload: FixedCommitmentRequest) {
        if (selectedStudentId === null) {
            return;
        }
        setErrorBanner(null);
        setInfoBanner(null);
        try {
            await coordinatorApi.assignMandatoryCommitment(selectedStudentId, payload);
            await Promise.all([loadSelectedStudentSchedule(selectedStudentId), loadSupervisedUsers()]);
            setInfoBanner('Mandatory fixed commitment added to the student calendar.');
        } catch (err) {
            if (err instanceof ApiError && err.status === 401) {
                onUnauthorized();
                return;
            }
            throw err;
        }
    }

    async function handleGenerateForStudent() {
        if (selectedStudentId === null) {
            return;
        }
        setGenerating(true);
        setErrorBanner(null);
        setInfoBanner(null);
        try {
            const updated = await coordinatorApi.generateUserSchedule(selectedStudentId, selectedWeek);
            setStudentSchedule(updated);
            await loadSupervisedUsers();

            const scheduledCount = updated.lastRunLog?.scheduledTaskCount ?? 0;
            const unscheduledCount = updated.unscheduledTasks.length;
            setInfoBanner(
                `Student schedule regenerated: ${scheduledCount} task(s) placed, ${unscheduledCount} unscheduled.`
            );
        } catch (err) {
            handleApiError(err, 'Failed to regenerate student schedule.');
        } finally {
            setGenerating(false);
        }
    }

    async function handleDeleteMandatoryItem(type: 'task' | 'commitment', itemId: number) {
        if (selectedStudentId === null) {
            return;
        }
        if (type === 'commitment') {
            setBusyCommitmentId(itemId);
        }
        setErrorBanner(null);
        setInfoBanner(null);
        try {
            await coordinatorApi.deleteMandatoryItem(type, itemId);
            await Promise.all([loadSelectedStudentSchedule(selectedStudentId), loadSupervisedUsers()]);
            setInfoBanner(`Mandatory ${type} removed from student plan.`);
        } catch (err) {
            handleApiError(err, `Failed to remove mandatory ${type}.`);
        } finally {
            setBusyCommitmentId(null);
        }
    }

    const selectedStudent = students.find((s) => s.id === selectedStudentId) ?? null;
    const selectedDaySummary = studentSchedule?.dailyStressSummaries.find(
        (d) => d.date === selectedDay
    );

    return (
        <main className="page-container">
            <div className="workspace-header">
                <div className="workspace-heading">
                    <h2>Coordinator Supervision Dashboard</h2>
                    <p className="workspace-meta">
                        Monitor supervised students&apos; weekly stress load and assign protected mandatory
                        commitments or tasks.
                    </p>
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

            <SupervisedUserList
                students={students}
                selectedStudentId={selectedStudentId}
                loading={loadingUsers}
                onSelectStudent={(id) => {
                    setSelectedStudentId(id);
                    setErrorBanner(null);
                    setInfoBanner(null);
                }}
            />

            {selectedStudent && (
                <div className="coordinator-banner">
                    <div>
                        <h3 className="coordinator-banner-title">
                            Inspecting: {selectedStudent.fullName} (@{selectedStudent.username})
                        </h3>
                        {studentSchedule && (
                            <p className="coordinator-banner-sub">
                                Daily Stress Budget: <strong>{studentSchedule.profile.dailyStressBudget}</strong> ·
                                Active hours:{' '}
                                <strong>
                                    {String(studentSchedule.profile.dayStartHour).padStart(2, '0')}:00–
                                    {String(studentSchedule.profile.dayEndHour).padStart(2, '0')}:00
                                </strong>{' '}
                                · Break: <strong>{studentSchedule.profile.breakMinutesBetweenBlocks} min</strong>
                            </p>
                        )}
                    </div>

                    <div className="workspace-actions">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            disabled={categories.length === 0}
                            onClick={() => setTaskModalOpen(true)}
                        >
                            + Mandatory Task
                        </button>
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => setCommitmentModalOpen(true)}
                        >
                            + Mandatory Commitment
                        </button>
                        <button
                            type="button"
                            className="btn btn-primary"
                            disabled={generating || loadingSchedule}
                            onClick={() => void handleGenerateForStudent()}
                        >
                            {generating ? 'Scheduling...' : 'Auto-Schedule Student'}
                        </button>
                    </div>
                </div>
            )}

            {loadingSchedule && !studentSchedule ? (
                <div className="center-state">Loading student weekly schedule...</div>
            ) : (
                studentSchedule && (
                    <>
                        <DailyStressMeter
                            summaries={studentSchedule.dailyStressSummaries}
                            selectedDay={selectedDay}
                            onSelectDay={setSelectedDay}
                        />

                        <div className="workspace-main-grid">
                            <WeeklyCalendarGrid
                                dailySummaries={studentSchedule.dailyStressSummaries}
                                commitmentInstances={studentSchedule.commitmentInstances}
                                scheduledBlocks={studentSchedule.scheduledBlocks}
                                selectedDay={selectedDay}
                                readOnly
                                onSelectDay={setSelectedDay}
                            />

                            <DayDetailPanel
                                selectedDay={selectedDay}
                                daySummary={selectedDaySummary}
                                commitments={studentSchedule.commitmentInstances}
                                blocks={studentSchedule.scheduledBlocks}
                                unscheduledTasks={studentSchedule.unscheduledTasks}
                                readOnly
                                busyCommitmentId={busyCommitmentId}
                                onCoordinatorDeleteItem={(type, id) => void handleDeleteMandatoryItem(type, id)}
                            />
                        </div>
                    </>
                )
            )}

            {taskModalOpen && selectedStudent && categories.length > 0 && (
                <TaskFormModal
                    categories={categories}
                    modalTitle={`Assign Mandatory Task — ${selectedStudent.fullName}`}
                    submitLabel="Assign Mandatory Task"
                    mandatoryNotice="This task will be marked mandatory: the student cannot delete it or alter its constraints, only mark it completed."
                    onClose={() => setTaskModalOpen(false)}
                    onSubmit={handleAssignMandatoryTask}
                />
            )}

            {commitmentModalOpen && selectedStudent && (
                <CommitmentFormModal
                    defaultStartDate={selectedWeek}
                    modalTitle={`Assign Mandatory Commitment — ${selectedStudent.fullName}`}
                    submitLabel="Assign Mandatory Commitment"
                    mandatoryNotice="This recurring commitment will be marked mandatory and protected from student deletion."
                    onClose={() => setCommitmentModalOpen(false)}
                    onSubmit={handleAssignMandatoryCommitment}
                />
            )}
        </main>
    );
}