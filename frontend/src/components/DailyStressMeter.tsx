import type { DailyStressSummaryDto } from '../types/models';
import { DAY_SHORT_LABELS, formatShortDate } from '../utils/dateUtils';

interface DailyStressMeterProps {
    summaries: DailyStressSummaryDto[];
    selectedDay: string;
    onSelectDay: (date: string) => void;
}

export function DailyStressMeter({ summaries, selectedDay, onSelectDay }: DailyStressMeterProps) {
    return (
        <section aria-label="Weekly daily stress budget overview">
            <div className="stress-strip">
                {summaries.map((day) => {
                    const safeBudget = Math.max(1, day.budget);
                    const pct = Math.min(100, Math.round((day.totalStress / safeBudget) * 100));
                    const isHigh = !day.overloaded && pct >= 80;

                    const barClass = day.overloaded
                        ? 'stress-bar-over'
                        : isHigh
                            ? 'stress-bar-high'
                            : 'stress-bar-ok';

                    const statusClass = day.overloaded
                        ? 'stress-status-over'
                        : isHigh
                            ? 'stress-status-high'
                            : 'stress-status-ok';

                    const statusLabel = day.overloaded ? 'OVERLOAD' : isHigh ? 'High' : 'Balanced';
                    const isSelected = day.date === selectedDay;

                    return (
                        <button
                            key={day.date}
                            type="button"
                            className={`stress-day-card ${isSelected ? 'selected' : ''}`}
                            onClick={() => onSelectDay(day.date)}
                            aria-pressed={isSelected}
                        >
                            <div className="stress-day-top">
                                <span className="stress-day-name">{DAY_SHORT_LABELS[day.dayOfWeek]}</span>
                                <span className="stress-day-date">{formatShortDate(day.date)}</span>
                            </div>

                            <div className="stress-bar-track" aria-hidden="true">
                                <div className={`stress-bar-fill ${barClass}`} style={{ width: `${pct}%` }} />
                            </div>

                            <div className="stress-day-bottom">
                <span className="stress-numbers">
                  {day.totalStress} / {day.budget}
                </span>
                                <span className={statusClass}>{statusLabel}</span>
                            </div>
                        </button>
                    );
                })}
            </div>
        </section>
    );
}