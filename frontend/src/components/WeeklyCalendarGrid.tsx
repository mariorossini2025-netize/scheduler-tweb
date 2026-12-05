import type {
    BlockStatus,
    DailyStressSummaryDto,
    FixedCommitmentInstanceDto,
    ScheduledBlockDto,
} from '../types/models';
import { DAY_SHORT_LABELS, formatShortDate, formatTime } from '../utils/dateUtils';

interface WeeklyCalendarGrid {
    dailySummaries: DailyStressSummaryDto[];
    commitmentInstances: FixedCommitmentInstanceDto[];
    scheduledBlocks: ScheduledBlockDto[];
    selectedDay: string;
    highlightedCategoryId?: number | null;
    readOnly?: boolean;
    busyBlockId?: number | null;
    onSelectDay: (date: string) => void;
    onUpdateBlockStatus?: (blockId: number, status: BlockStatus) => void;
}

type TimelineItem =
    | { kind: 'fixed'; sortKey: string; data: FixedCommitmentInstanceDto }
    | { kind: 'block'; sortKey: string; data: ScheduledBlockDto };

export function WeeklyCalendarGrid({
                                       dailySummaries,
                                       commitmentInstances,
                                       scheduledBlocks,
                                       selectedDay,
                                       highlightedCategoryId = null,
                                       readOnly = false,
                                       busyBlockId = null,
                                       onSelectDay,
                                       onUpdateBlockStatus,
                                   }: WeeklyCalendarGrid) {
    return (
        <section className="card" aria-label="Weekly schedule calendar">
            <h3 className="section-title">Weekly Calendar (Click a day to inspect details)</h3>

            <div className="calendar-grid">
                {dailySummaries.map((day) => {
                    const isSelected = day.date === selectedDay;

                    const dayItems: TimelineItem[] = [
                        ...commitmentInstances
                            .filter((c) => c.date === day.date)
                            .map((c) => ({ kind: 'fixed' as const, sortKey: c.startTime, data: c })),
                        ...scheduledBlocks
                            .filter((b) => b.date === day.date)
                            .map((b) => ({ kind: 'block' as const, sortKey: b.startTime, data: b })),
                    ].sort((a, b) => a.sortKey.localeCompare(b.sortKey));

                    return (
                        <div
                            key={day.date}
                            className={`calendar-col ${isSelected ? 'selected' : ''}`}
                            onClick={() => onSelectDay(day.date)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    onSelectDay(day.date);
                                }
                            }}
                        >
                            <div className="calendar-col-header">
                                <strong>{DAY_SHORT_LABELS[day.dayOfWeek]}</strong>
                                <span>{formatShortDate(day.date)}</span>
                            </div>

                            {dayItems.length === 0 ? (
                                <div className="calendar-empty">Free day</div>
                            ) : (
                                dayItems.map((entry) => {
                                    if (entry.kind === 'fixed') {
                                        const comm = entry.data;
                                        return (
                                            <article
                                                key={`fixed-${comm.commitmentId}-${comm.date}-${comm.startTime}`}
                                                className={`calendar-item calendar-item-fixed ${comm.mandatory ? 'mandatory' : ''}`}
                                            >
                        <span className="calendar-item-time">
                          {formatTime(comm.startTime)}–{formatTime(comm.endTime)}
                        </span>
                                                <span className="calendar-item-title">{comm.title}</span>
                                                <div className="calendar-item-meta">
                                                    <span>Fixed · {comm.stressLoad} str</span>
                                                    {comm.mandatory && <span className="badge badge-mandatory">Mandatory</span>}
                                                </div>
                                            </article>
                                        );
                                    }

                                    const block = entry.data;
                                    const isCompleted = block.status === 'COMPLETED';
                                    const isSkipped = block.status === 'SKIPPED';
                                    const isBusy = busyBlockId === block.id;

                                    let filterClass = '';
                                    if (highlightedCategoryId !== null) {
                                        filterClass =
                                            block.categoryId === highlightedCategoryId
                                                ? 'block-highlighted'
                                                : 'block-dimmed';
                                    }

                                    return (
                                        <article
                                            key={`block-${block.id}`}
                                            className={`calendar-item ${isCompleted ? 'completed' : ''} ${isSkipped ? 'skipped' : ''} ${filterClass}`}
                                            style={{ borderLeftColor: block.categoryColorHex }}
                                        >
                      <span className="calendar-item-time">
                        {formatTime(block.startTime)}–{formatTime(block.endTime)}
                      </span>
                                            <span className="calendar-item-title">{block.taskTitle}</span>
                                            <div className="calendar-item-meta">
                        <span>
                          {block.categoryName} · {block.stressLoad} str
                        </span>
                                                {block.mandatory && <span className="badge badge-mandatory">Mandatory</span>}
                                                {isCompleted && <span className="badge badge-success">Done</span>}
                                                {isSkipped && <span className="badge badge-danger">Skipped</span>}
                                            </div>

                                            {!readOnly && onUpdateBlockStatus && (
                                                <div className="calendar-item-actions" onClick={(e) => e.stopPropagation()}>
                                                    {!isCompleted ? (
                                                        <button
                                                            type="button"
                                                            className="mini-btn mini-btn-done"
                                                            disabled={isBusy}
                                                            onClick={() => onUpdateBlockStatus(block.id, 'COMPLETED')}
                                                        >
                                                            Done
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            className="mini-btn"
                                                            disabled={isBusy}
                                                            onClick={() => onUpdateBlockStatus(block.id, 'PLANNED')}
                                                        >
                                                            Undo
                                                        </button>
                                                    )}

                                                    {!isSkipped && !isCompleted && (
                                                        <button
                                                            type="button"
                                                            className="mini-btn mini-btn-skip"
                                                            disabled={isBusy}
                                                            onClick={() => onUpdateBlockStatus(block.id, 'SKIPPED')}
                                                        >
                                                            Skip
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </article>
                                    );
                                })
                            )}
                        </div>
                    );
                })}
            </div>
        </section>
    );
}