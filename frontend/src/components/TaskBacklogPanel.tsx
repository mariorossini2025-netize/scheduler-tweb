import type { TaskCategoryDto, TaskDto, TaskStatus } from '../types/models';
import { DAY_SHORT_LABELS, formatShortDate } from '../utils/dateUtils';

export type MandatoryFilter = 'ALL' | 'MANDATORY' | 'PERSONAL';

interface TaskBacklogPanelProps {
    tasks: TaskDto[];
    categories: TaskCategoryDto[];
    statusFilter: TaskStatus | 'ALL';
    categoryFilter: number | null;
    mandatoryFilter: MandatoryFilter;
    loading: boolean;
    busyTaskId: number | null;
    onStatusFilterChange: (value: TaskStatus | 'ALL') => void;
    onCategoryFilterChange: (categoryId: number | null) => void;
    onMandatoryFilterChange: (value: MandatoryFilter) => void;
    onDeleteTask: (taskId: number) => void;
    onEditTask?: (task: TaskDto) => void;
}

export function TaskBacklogPanel({
                                     tasks,
                                     categories,
                                     statusFilter,
                                     categoryFilter,
                                     mandatoryFilter,
                                     loading,
                                     busyTaskId,
                                     onStatusFilterChange,
                                     onCategoryFilterChange,
                                     onMandatoryFilterChange,
                                     onDeleteTask,
                                     onEditTask,
                                 }: TaskBacklogPanelProps) {
    return (
        <section className="card" aria-label="Task backlog">
            <div className="workspace-header" style={{ marginBottom: '0.75rem' }}>
                <h3 className="section-title" style={{ marginBottom: 0 }}>
                    Task Backlog ({tasks.length})
                </h3>
                {categoryFilter !== null && (
                    <span className="badge badge-user">Highlighting matching category on calendar</span>
                )}
            </div>

            <div className="filter-bar">
                <div className="filter-field">
                    <label htmlFor="filter-status">Status</label>
                    <select
                        id="filter-status"
                        className="form-control"
                        value={statusFilter}
                        onChange={(e) => onStatusFilterChange(e.target.value as TaskStatus | 'ALL')}
                    >
                        <option value="ALL">All statuses</option>
                        <option value="PENDING">Pending</option>
                        <option value="SCHEDULED">Scheduled</option>
                        <option value="COMPLETED">Completed</option>
                    </select>
                </div>

                <div className="filter-field">
                    <label htmlFor="filter-category">Category (syncs with calendar)</label>
                    <select
                        id="filter-category"
                        className="form-control"
                        value={categoryFilter === null ? '' : String(categoryFilter)}
                        onChange={(e) =>
                            onCategoryFilterChange(e.target.value === '' ? null : Number(e.target.value))
                        }
                    >
                        <option value="">All categories</option>
                        {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                                {cat.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="filter-field">
                    <label htmlFor="filter-mandatory">Assignment Type</label>
                    <select
                        id="filter-mandatory"
                        className="form-control"
                        value={mandatoryFilter}
                        onChange={(e) => onMandatoryFilterChange(e.target.value as MandatoryFilter)}
                    >
                        <option value="ALL">All tasks</option>
                        <option value="MANDATORY">Mandatory only (Tutor)</option>
                        <option value="PERSONAL">Personal only</option>
                    </select>
                </div>
            </div>

            {loading ? (
                <p className="workspace-meta">Loading tasks...</p>
            ) : tasks.length === 0 ? (
                <p className="workspace-meta">No tasks match the selected filters.</p>
            ) : (
                <div className="task-grid">
                    {tasks.map((task) => {
                        const isBusy = busyTaskId === task.id;
                        return (
                            <article key={task.id} className="task-card">
                                <div>
                                    <div className="task-card-header">
                                        <h4 className="task-card-title">{task.title}</h4>
                                        <span
                                            className={`badge ${
                                                task.status === 'COMPLETED'
                                                    ? 'badge-success'
                                                    : task.status === 'SCHEDULED'
                                                        ? 'badge-user'
                                                        : 'badge-mandatory'
                                            }`}
                                        >
                      {task.status}
                    </span>
                                    </div>

                                    <div className="task-card-meta" style={{ marginTop: '0.35rem' }}>
                    <span className="category-pill">
                      <span
                          className="category-dot"
                          style={{ backgroundColor: task.categoryColorHex }}
                      />
                        {task.categoryName}
                    </span>
                                        <span>· {task.estimatedMinutes} min</span>
                                        <span>· {task.totalStress} str</span>
                                        <span>· Priority {task.importance}/5</span>
                                    </div>

                                    {task.description && (
                                        <p className="detail-entry-desc" style={{ marginTop: '0.45rem' }}>
                                            {task.description}
                                        </p>
                                    )}

                                    <div className="task-card-meta" style={{ marginTop: '0.4rem' }}>
                                        <span>Slot: {task.preferredTimeSlot}</span>
                                        {task.deadline && <span>· Due {formatShortDate(task.deadline)}</span>}
                                        <span>
                      · Days: {task.allowedDays.map((d) => DAY_SHORT_LABELS[d]).join(', ')}
                    </span>
                                    </div>
                                </div>

                                <div className="task-card-footer">
                                    <div>
                                        {task.mandatory ? (
                                            <span className="badge badge-mandatory">
                        Locked by {task.createdByName}
                      </span>
                                        ) : (
                                            <span className="workspace-meta" style={{ fontSize: '0.76rem' }}>
                        Personal task
                      </span>
                                        )}
                                    </div>

                                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                                        {!task.mandatory && onEditTask && (
                                            <button
                                                type="button"
                                                className="btn btn-secondary btn-sm"
                                                disabled={isBusy}
                                                onClick={() => onEditTask(task)}
                                            >
                                                Edit
                                            </button>
                                        )}
                                        {!task.mandatory && (
                                            <button
                                                type="button"
                                                className="btn btn-danger btn-sm"
                                                disabled={isBusy}
                                                onClick={() => onDeleteTask(task.id)}
                                            >
                                                {isBusy ? 'Deleting...' : 'Delete'}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </section>
    );
}