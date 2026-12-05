import type { SupervisedUserOverviewDto } from '../types/models';

interface SupervisedUserListProps {
    students: SupervisedUserOverviewDto[];
    selectedStudentId: number | null;
    loading: boolean;
    onSelectStudent: (studentId: number) => void;
}

export function SupervisedUserList({
                                       students,
                                       selectedStudentId,
                                       loading,
                                       onSelectStudent,
                                   }: SupervisedUserListProps) {
    if (loading && students.length === 0) {
        return (
            <section className="card" style={{ marginBottom: '1.2rem' }}>
                <p className="workspace-meta">Loading supervised students...</p>
            </section>
        );
    }

    if (students.length === 0) {
        return (
            <section className="card" style={{ marginBottom: '1.2rem' }}>
                <p className="workspace-meta">No students are currently assigned to your supervision.</p>
            </section>
        );
    }

    return (
        <section aria-label="Supervised students overview">
            <div className="roster-grid">
                {students.map((student) => {
                    const isSelected = student.id === selectedStudentId;
                    return (
                        <button
                            key={student.id}
                            type="button"
                            className={`student-card ${isSelected ? 'selected' : ''}`}
                            onClick={() => onSelectStudent(student.id)}
                            aria-pressed={isSelected}
                        >
                            <div className="student-card-top">
                                <div>
                                    <span className="student-card-name">{student.fullName}</span>
                                    <span className="student-card-username">@{student.username}</span>
                                </div>
                                {student.hasOverloadedDay ? (
                                    <span className="badge badge-danger">Overload Alert</span>
                                ) : (
                                    <span className="badge badge-success">Balanced</span>
                                )}
                            </div>

                            <div className="student-card-metrics">
                <span className="student-metric-pill">
                  Peak: {student.maxDailyStress} / {student.dailyStressBudget}
                </span>
                                <span className="student-metric-pill">
                  Week Stress: {student.weeklyTotalStress}
                </span>
                                <span className="student-metric-pill">
                  Mandatory: {student.mandatoryItemCount}
                </span>
                            </div>

                            <div className="student-card-metrics">
                                <span>Pending: {student.pendingTaskCount}</span>
                                <span>· Scheduled: {student.scheduledTaskCount}</span>
                                <span>· Done: {student.completedTaskCount}</span>
                            </div>
                        </button>
                    );
                })}
            </div>
        </section>
    );
}