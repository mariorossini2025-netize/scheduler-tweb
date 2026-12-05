import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError } from '../api/client';
import type {
    DayOfWeek,
    PreferredTimeSlot,
    TaskCategoryDto,
    TaskDto,
    TaskRequest,
} from '../types/models';
import { ALL_DAYS, DAY_SHORT_LABELS } from '../utils/dateUtils';

interface TaskFormModalProps {
    categories: TaskCategoryDto[];
    initialTask?: TaskDto | null;
    modalTitle?: string;
    submitLabel?: string;
    mandatoryNotice?: string;
    onClose: () => void;
    onSubmit: (payload: TaskRequest) => Promise<void>;
}

const DEFAULT_ALLOWED_DAYS: DayOfWeek[] = [
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
];

export function TaskFormModal({
                                  categories,
                                  initialTask = null,
                                  modalTitle,
                                  submitLabel,
                                  mandatoryNotice,
                                  onClose,
                                  onSubmit,
                              }: TaskFormModalProps) {
    const defaultCategory = categories[0];

    const [title, setTitle] = useState(initialTask?.title ?? '');
    const [description, setDescription] = useState(initialTask?.description ?? '');
    const [categoryId, setCategoryId] = useState<number>(
        initialTask?.categoryId ?? defaultCategory?.id ?? 0
    );
    const [estimatedMinutes, setEstimatedMinutes] = useState<string>(
        String(initialTask?.estimatedMinutes ?? 60)
    );
    const [stressPerHour, setStressPerHour] = useState<string>(
        String(initialTask?.stressPerHour ?? defaultCategory?.defaultStressPerHour ?? 18)
    );
    const [importance, setImportance] = useState<string>(String(initialTask?.importance ?? 3));
    const [deadline, setDeadline] = useState<string>(initialTask?.deadline ?? '');
    const [preferredTimeSlot, setPreferredTimeSlot] = useState<PreferredTimeSlot>(
        initialTask?.preferredTimeSlot ?? 'ANY'
    );
    const [allowedDays, setAllowedDays] = useState<DayOfWeek[]>(
        initialTask?.allowedDays ?? DEFAULT_ALLOWED_DAYS
    );

    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [serverError, setServerError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const heading = modalTitle ?? (initialTask ? 'Edit Task' : 'New Task');
    const buttonText = submitLabel ?? (initialTask ? 'Save Changes' : 'Create Task');

    function handleCategoryChange(nextId: number) {
        setCategoryId(nextId);
        // When creating a new task, suggest the category's default stress rate
        if (!initialTask) {
            const matched = categories.find((c) => c.id === nextId);
            if (matched) {
                setStressPerHour(String(matched.defaultStressPerHour));
            }
        }
    }

    function toggleDay(day: DayOfWeek) {
        setAllowedDays((prev) =>
            prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
        );
    }

    function validate(): TaskRequest | null {
        const errors: Record<string, string> = {};
        const trimmedTitle = title.trim();
        const minutesNum = Number(estimatedMinutes);
        const stressNum = Number(stressPerHour);
        const importanceNum = Number(importance);

        if (!trimmedTitle) {
            errors.title = 'Title is required.';
        } else if (trimmedTitle.length > 120) {
            errors.title = 'Title cannot exceed 120 characters.';
        }

        if (description.trim().length > 500) {
            errors.description = 'Description cannot exceed 500 characters.';
        }

        if (!categoryId) {
            errors.categoryId = 'Select a category.';
        }

        if (!Number.isInteger(minutesNum) || minutesNum < 15 || minutesNum > 480) {
            errors.estimatedMinutes = 'Duration must be an integer between 15 and 480 minutes.';
        }

        if (!Number.isInteger(stressNum) || stressNum < 1 || stressNum > 100) {
            errors.stressPerHour = 'Stress/hour must be an integer between 1 and 100.';
        }

        if (!Number.isInteger(importanceNum) || importanceNum < 1 || importanceNum > 5) {
            errors.importance = 'Importance must be between 1 and 5.';
        }

        if (allowedDays.length === 0) {
            errors.allowedDays = 'Select at least one allowed day.';
        }

        if (Object.keys(errors).length > 0) {
            setFieldErrors(errors);
            return null;
        }

        setFieldErrors({});
        return {
            categoryId,
            title: trimmedTitle,
            description: description.trim(),
            estimatedMinutes: minutesNum,
            stressPerHour: stressNum,
            importance: importanceNum,
            deadline: deadline ? deadline : null,
            preferredTimeSlot,
            allowedDays,
            status: initialTask?.status,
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
                setServerError('Unexpected error while saving task.');
            }
        } finally {
            setSubmitting(false);
        }
    }

    const estimatedTotalStress =
        Number.isFinite(Number(estimatedMinutes)) && Number.isFinite(Number(stressPerHour))
            ? Math.round((Number(stressPerHour) * Number(estimatedMinutes)) / 60)
            : 0;

    return (
        <div
            className="modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="task-modal-title"
            onClick={onClose}
        >
            <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3 id="task-modal-title">{heading}</h3>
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
                        <label htmlFor="task-title">Title *</label>
                        <input
                            id="task-title"
                            className="form-control"
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g. Study Spring Data JPA Relationships"
                        />
                        {fieldErrors.title && <span className="field-error">{fieldErrors.title}</span>}
                    </div>

                    <div className="form-group">
                        <label htmlFor="task-description">Description</label>
                        <textarea
                            id="task-description"
                            className="form-control"
                            rows={2}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Optional notes or checklist details"
                        />
                        {fieldErrors.description && (
                            <span className="field-error">{fieldErrors.description}</span>
                        )}
                    </div>

                    <div className="form-grid-2">
                        <div className="form-group">
                            <label htmlFor="task-category">Category *</label>
                            <select
                                id="task-category"
                                className="form-control"
                                value={categoryId}
                                onChange={(e) => handleCategoryChange(Number(e.target.value))}
                            >
                                {categories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.name} (default {cat.defaultStressPerHour}/h)
                                    </option>
                                ))}
                            </select>
                            {fieldErrors.categoryId && (
                                <span className="field-error">{fieldErrors.categoryId}</span>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="task-slot">Preferred Time Slot *</label>
                            <select
                                id="task-slot"
                                className="form-control"
                                value={preferredTimeSlot}
                                onChange={(e) => setPreferredTimeSlot(e.target.value as PreferredTimeSlot)}
                            >
                                <option value="ANY">Any time</option>
                                <option value="MORNING">Morning (08:00–12:00)</option>
                                <option value="AFTERNOON">Afternoon (12:00–18:00)</option>
                                <option value="EVENING">Evening (18:00–22:00)</option>
                            </select>
                        </div>
                    </div>

                    <div className="form-grid-3">
                        <div className="form-group">
                            <label htmlFor="task-minutes">Duration (min) *</label>
                            <input
                                id="task-minutes"
                                className="form-control"
                                type="number"
                                min={15}
                                max={480}
                                step={15}
                                value={estimatedMinutes}
                                onChange={(e) => setEstimatedMinutes(e.target.value)}
                            />
                            {fieldErrors.estimatedMinutes && (
                                <span className="field-error">{fieldErrors.estimatedMinutes}</span>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="task-stress">Stress / hour *</label>
                            <input
                                id="task-stress"
                                className="form-control"
                                type="number"
                                min={1}
                                max={100}
                                value={stressPerHour}
                                onChange={(e) => setStressPerHour(e.target.value)}
                            />
                            <span className="form-hint">Total impact: ~{Math.max(0, estimatedTotalStress)} str</span>
                            {fieldErrors.stressPerHour && (
                                <span className="field-error">{fieldErrors.stressPerHour}</span>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="task-importance">Importance (1–5) *</label>
                            <input
                                id="task-importance"
                                className="form-control"
                                type="number"
                                min={1}
                                max={5}
                                value={importance}
                                onChange={(e) => setImportance(e.target.value)}
                            />
                            {fieldErrors.importance && (
                                <span className="field-error">{fieldErrors.importance}</span>
                            )}
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="task-deadline">Deadline (optional)</label>
                        <input
                            id="task-deadline"
                            className="form-control"
                            type="date"
                            value={deadline}
                            onChange={(e) => setDeadline(e.target.value)}
                        />
                    </div>

                    <div className="form-group">
                        <label>Allowed Days *</label>
                        <div className="day-picker-group">
                            {ALL_DAYS.map((day) => {
                                const active = allowedDays.includes(day);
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
                        {fieldErrors.allowedDays && (
                            <span className="field-error">{fieldErrors.allowedDays}</span>
                        )}
                    </div>

                    <div className="modal-footer">
                        <button type="button" className="btn btn-secondary" onClick={onClose}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={submitting}>
                            {submitting ? 'Saving...' : buttonText}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}