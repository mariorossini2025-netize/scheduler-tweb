import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError } from '../api/client';
import type { DayOfWeek, FixedCommitmentRequest } from '../types/models';
import { addDays, ALL_DAYS, DAY_SHORT_LABELS } from '../utils/dateUtils';

interface CommitmentFormModalProps {
    defaultStartDate: string;
    modalTitle?: string;
    submitLabel?: string;
    mandatoryNotice?: string;
    onClose: () => void;
    onSubmit: (payload: FixedCommitmentRequest) => Promise<void>;
}

export function CommitmentFormModal({
                                        defaultStartDate,
                                        modalTitle = 'New Fixed Commitment',
                                        submitLabel = 'Create Commitment',
                                        mandatoryNotice,
                                        onClose,
                                        onSubmit,
                                    }: CommitmentFormModalProps) {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [startDate, setStartDate] = useState(defaultStartDate);
    const [endDate, setEndDate] = useState(addDays(defaultStartDate, 28));
    const [daysOfWeek, setDaysOfWeek] = useState<DayOfWeek[]>(['MONDAY', 'WEDNESDAY']);
    const [startTime, setStartTime] = useState('14:00');
    const [endTime, setEndTime] = useState('16:00');
    const [stressPerHour, setStressPerHour] = useState('15');

    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [serverError, setServerError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    function toggleDay(day: DayOfWeek) {
        setDaysOfWeek((prev) =>
            prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
        );
    }

    function validate(): FixedCommitmentRequest | null {
        const errors: Record<string, string> = {};
        const trimmedTitle = title.trim();
        const stressNum = Number(stressPerHour);

        if (!trimmedTitle) {
            errors.title = 'Title is required.';
        } else if (trimmedTitle.length > 120) {
            errors.title = 'Title cannot exceed 120 characters.';
        }

        if (description.trim().length > 500) {
            errors.description = 'Description cannot exceed 500 characters.';
        }

        if (!startDate) {
            errors.startDate = 'Start date is required.';
        }
        if (!endDate) {
            errors.endDate = 'End date is required.';
        } else if (startDate && endDate < startDate) {
            errors.endDate = 'End date cannot be before start date.';
        }

        if (!startTime) {
            errors.startTime = 'Start time is required.';
        }
        if (!endTime) {
            errors.endTime = 'End time is required.';
        } else if (startTime && endTime <= startTime) {
            errors.endTime = 'End time must be strictly after start time.';
        }

        if (!Number.isInteger(stressNum) || stressNum < 0 || stressNum > 100) {
            errors.stressPerHour = 'Stress/hour must be an integer between 0 and 100.';
        }

        if (daysOfWeek.length === 0) {
            errors.daysOfWeek = 'Select at least one recurring day.';
        }

        if (Object.keys(errors).length > 0) {
            setFieldErrors(errors);
            return null;
        }

        setFieldErrors({});
        return {
            title: trimmedTitle,
            description: description.trim(),
            startDate,
            endDate,
            daysOfWeek,
            startTime,
            endTime,
            stressPerHour: stressNum,
        };
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setServerError(null);

        const payload = validate();
        if (!payload) {
            return;
        }

        setSubmitting(true);
        try {
            await onSubmit(payload);
            onClose();
        } catch (err) {
            if (err instanceof ApiError) {
                setServerError(err.message);
                if (Object.keys(err.fieldErrors).length > 0) {
                    setFieldErrors(err.fieldErrors);
                }
            } else {
                setServerError('Unexpected error while saving fixed commitment.');
            }
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div
            className="modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="commitment-modal-title"
            onClick={onClose}
        >
            <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3 id="commitment-modal-title">{modalTitle}</h3>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
                        Close
                    </button>
                </div>

                {mandatoryNotice && <div className="alert alert-info">{mandatoryNotice}</div>}

                {serverError && (
                    <div className="alert alert-error" role="alert">
                        {serverError}
                    </div>
                )}

                <form onSubmit={handleSubmit} noValidate>
                    <div className="form-group">
                        <label htmlFor="comm-title">Title *</label>
                        <input
                            id="comm-title"
                            className="form-control"
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g. Algorithms Laboratory"
                        />
                        {fieldErrors.title && <span className="field-error">{fieldErrors.title}</span>}
                    </div>

                    <div className="form-group">
                        <label htmlFor="comm-description">Description</label>
                        <textarea
                            id="comm-description"
                            className="form-control"
                            rows={2}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Room, professor, or location notes"
                        />
                        {fieldErrors.description && (
                            <span className="field-error">{fieldErrors.description}</span>
                        )}
                    </div>

                    <div className="form-grid-2">
                        <div className="form-group">
                            <label htmlFor="comm-start-date">Start Date *</label>
                            <input
                                id="comm-start-date"
                                className="form-control"
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                            />
                            {fieldErrors.startDate && (
                                <span className="field-error">{fieldErrors.startDate}</span>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="comm-end-date">End Date *</label>
                            <input
                                id="comm-end-date"
                                className="form-control"
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                            />
                            {fieldErrors.endDate && <span className="field-error">{fieldErrors.endDate}</span>}
                        </div>
                    </div>

                    <div className="form-grid-3">
                        <div className="form-group">
                            <label htmlFor="comm-start-time">Start Time *</label>
                            <input
                                id="comm-start-time"
                                className="form-control"
                                type="time"
                                value={startTime}
                                onChange={(e) => setStartTime(e.target.value)}
                            />
                            {fieldErrors.startTime && (
                                <span className="field-error">{fieldErrors.startTime}</span>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="comm-end-time">End Time *</label>
                            <input
                                id="comm-end-time"
                                className="form-control"
                                type="time"
                                value={endTime}
                                onChange={(e) => setEndTime(e.target.value)}
                            />
                            {fieldErrors.endTime && <span className="field-error">{fieldErrors.endTime}</span>}
                        </div>

                        <div className="form-group">
                            <label htmlFor="comm-stress">Stress / hour *</label>
                            <input
                                id="comm-stress"
                                className="form-control"
                                type="number"
                                min={0}
                                max={100}
                                value={stressPerHour}
                                onChange={(e) => setStressPerHour(e.target.value)}
                            />
                            {fieldErrors.stressPerHour && (
                                <span className="field-error">{fieldErrors.stressPerHour}</span>
                            )}
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Recurring Days *</label>
                        <div className="day-picker-group">
                            {ALL_DAYS.map((day) => {
                                const active = daysOfWeek.includes(day);
                                return (
                                    <button
                                        key={day}
                                        type="button"
                                        className={`day-chip ${active ? 'active' : ''}`}
                                        aria-pressed={active}
                                        onClick={() => toggleDay(day)}
                                    >
                                        {DAY_SHORT_LABELS[day]}
                                    </button>
                                );
                            })}
                        </div>
                        {fieldErrors.daysOfWeek && (
                            <span className="field-error">{fieldErrors.daysOfWeek}</span>
                        )}
                    </div>

                    <div className="modal-footer">
                        <button type="button" className="btn btn-secondary" onClick={onClose}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={submitting}>
                            {submitting ? 'Saving...' : submitLabel}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}