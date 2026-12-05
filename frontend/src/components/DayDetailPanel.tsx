import type {
    BlockStatus,
    DailyStressSummaryDto,
    FixedCommitmentInstanceDto,
    ScheduledBlockDto,
    UnscheduledTaskDto,
} from '../types/models';
import { DAY_SHORT_LABELS, formatShortDate, formatTime } from '../utils/dateUtils';

interface DayDetailPanelProps {
    selectedDay: string;
    daySummary: DailyStressSummaryDto | undefined;
    commitments: FixedCommitmentInstanceDto[];
    blocks: ScheduledBlockDto[];
    unscheduledTasks: UnscheduledTaskDto[];
    readOnly?: boolean;
    busyBlockId?: number | null;
    busyCommitmentId?: number | null;
    onUpdateBlockStatus?: (blockId: number, status: BlockStatus) => void;
    onDeleteCommitment?: (commitmentId: number) => void;
    onCoordinatorDeleteItem?: (type: 'task' | 'commitment', id: number) => void;
}

export function DayDetailPanel({
                                   selectedDay,
                                   daySummary,
                                   commitments,
                                   blocks,
                                   unscheduledTasks,
                                   readOnly = false,
                                   busyBlockId = null,
                                   busyCommitmentId = null,
                                   onUpdateBlockStatus,
                                   onDeleteCommitment,
                                   onCoordinatorDeleteItem,
                               }: DayDetailPanelProps) {
    const dayCommitments = commitments
        .filter((c) => c.date === selectedDay)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const dayBlocks = blocks
        .filter((b) => b.date === selectedDay)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const dayLabel = daySummary
        ? `${DAY_SHORT_LABELS[daySummary.dayOfWeek]}, ${formatShortDate(daySummary.date)}`
        : formatShortDate(selectedDay);

    return (
        <aside className="card" aria-label="Selected day details">
            <h3 className="section-title">Day Details — {dayLabel}</h3>

            {daySummary && (
                <div className="detail-stress-row">
                    <span className="detail-stat-chip">Fixed: {daySummary.fixedStress}</span>
                    <span className="detail-stat-chip">Tasks: {daySummary.scheduledStress}</span>
                    <span className="detail-stat-chip">
            Total: <strong>{daySummary.totalStress}</strong> / {daySummary.budget}
          </span>
                    {daySummary.overloaded && <span className="badge badge-danger">Over Budget</span>}
                </div>
            )}

            {dayCommitments.length === 0 && dayBlocks.length === 0 ? (
                <p className="workspace-meta">No fixed commitments or scheduled blocks on this day.</p>
            ) : (
                <div className="detail-list">
                    {dayCommitments.map((comm) => {
                        const isDeleting = busyCommitmentId === comm.commitmentId;
                        return (
                            <div
                                key={`detail-fixed-${comm.commitmentId}-${comm.startTime}`}
                                className="detail-entry"
                                style={{ borderLeftColor: comm.mandatory ? '#d97706' : '#475569' }}
                            >
                                <div className="detail-entry-top">
                                    <span className="detail-entry-title">{comm.title}</span>
                                    {comm.mandatory && <span className="badge badge-mandatory">Mandatory</span>}
                                </div>
                                <div className="calendar-item-meta">
                  <span>
                    {formatTime(comm.startTime)}–{formatTime(comm.endTime)} · Fixed ·{' '}
                      {comm.stressLoad} stress
                  </span>
                                </div>
                                {comm.description && <p className="detail-entry-desc">{comm.description}</p>}
                                <div className="calendar-item-meta">Created by {comm.createdByName}</div>

                                {!readOnly && !comm.mandatory && onDeleteCommitment && (
                                    <div className="calendar-item-actions" style={{ marginTop: '0.45rem' }}>
                                        <button
                                            type="button"
                                            className="mini-btn"
                                            disabled={isDeleting}
                                            onClick={() => onDeleteCommitment(comm.commitmentId)}
                                        >
                                            {isDeleting ? 'Deleting...' : 'Delete Series'}
                                        </button>
                                    </div>
                                )}

                                {readOnly && comm.mandatory && onCoordinatorDeleteItem && (
                                    <div className="calendar-item-actions" style={{ marginTop: '0.45rem' }}>
                                        <button
                                            type="button"
                                            className="mini-btn mini-btn-skip"
                                            disabled={isDeleting}
                                            onClick={() => onCoordinatorDeleteItem('commitment', comm.commitmentId)}
                                        >
                                            {isDeleting ? 'Removing...' : 'Remove Mandatory Commitment'}
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })}

                    {dayBlocks.map((block) => {
                        const isBusy = busyBlockId === block.id;
                        return (
                            <div
                                key={`detail-block-${block.id}`}
                                className="detail-entry"
                                style={{ borderLeftColor: block.categoryColorHex }}
                            >
                                <div className="detail-entry-top">
                                    <span className="detail-entry-title">{block.taskTitle}</span>
                                    <span
                                        className={`badge ${
                                            block.status === 'COMPLETED'
                                                ? 'badge-success'
                                                : block.status === 'SKIPPED'
                                                    ? 'badge-danger'
                                                    : 'badge-user'
                                        }`}
                                    >
                    {block.status}
                  </span>
                                </div>
                                <div className="calendar-item-meta">
                  <span>
                    {formatTime(block.startTime)}–{formatTime(block.endTime)} ·{' '}
                      {block.categoryName} · {block.stressLoad} stress · P{block.importance}
                  </span>
                                    {block.mandatory && <span className="badge badge-mandatory">Mandatory</span>}
                                </div>

                                {!readOnly && onUpdateBlockStatus && (
                                    <div className="calendar-item-actions" style={{ marginTop: '0.45rem' }}>
                                        {block.status !== 'COMPLETED' ? (
                                            <button
                                                type="button"
                                                className="mini-btn mini-btn-done"
                                                disabled={isBusy}
                                                onClick={() => onUpdateBlockStatus(block.id, 'COMPLETED')}
                                            >
                                                Mark Completed
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                className="mini-btn"
                                                disabled={isBusy}
                                                onClick={() => onUpdateBlockStatus(block.id, 'PLANNED')}
                                            >
                                                Reopen
                                            </button>
                                        )}

                                        {block.status === 'PLANNED' && (
                                            <button
                                                type="button"
                                                className="mini-btn mini-btn-skip"
                                                disabled={isBusy}
                                                onClick={() => onUpdateBlockStatus(block.id, 'SKIPPED')}
                                            >
                                                Skip Block
                                            </button>
                                        )}
                                    </div>
                                )}

                                {readOnly && block.mandatory && onCoordinatorDeleteItem && (
                                    <div className="calendar-item-actions" style={{ marginTop: '0.45rem' }}>
                                        <button
                                            type="button"
                                            className="mini-btn mini-btn-skip"
                                            onClick={() => onCoordinatorDeleteItem('task', block.taskId)}
                                        >
                                            Remove Mandatory Task
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            <div className="unscheduled-section">
                <h4 className="section-title" style={{ fontSize: '0.95rem' }}>
                    Pending / Unscheduled Tasks ({unscheduledTasks.length})
                </h4>

                {unscheduledTasks.length === 0 ? (
                    <p className="workspace-meta">All pending tasks fit within this week&apos;s stress budget.</p>
                ) : (
                    unscheduledTasks.map((item) => (
                        <div key={item.task.id} className="unscheduled-item">
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                                <div>
                                    <strong>{item.task.title}</strong> ({item.task.estimatedMinutes} min,{' '}
                                    {item.task.totalStress} str)
                                    {item.task.mandatory && (
                                        <span className="badge badge-mandatory" style={{ marginLeft: '0.4rem' }}>
                      Mandatory
                    </span>
                                    )}
                                </div>
                                {readOnly && item.task.mandatory && onCoordinatorDeleteItem && (
                                    <button
                                        type="button"
                                        className="mini-btn"
                                        onClick={() => onCoordinatorDeleteItem('task', item.task.id)}
                                    >
                                        Remove
                                    </button>
                                )}
                            </div>
                            <span className="unscheduled-reason">{item.reason}</span>
                        </div>
                    ))
                )}
            </div>
        </aside>
    );
}