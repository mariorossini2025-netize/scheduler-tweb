import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError } from '../api/client';
import type { SchedulingProfileDto, UpdateProfileRequest } from '../types/models';

interface ProfileSettingsModalProps {
    profile: SchedulingProfileDto;
    onClose: () => void;
    onSubmit: (payload: UpdateProfileRequest) => Promise<void>;
}

export function ProfileSettingsModal({
                                         profile,
                                         onClose,
                                         onSubmit,
                                     }: ProfileSettingsModalProps) {
    const [dailyStressBudget, setDailyStressBudget] = useState(String(profile.dailyStressBudget));
    const [dayStartHour, setDayStartHour] = useState(String(profile.dayStartHour));
    const [dayEndHour, setDayEndHour] = useState(String(profile.dayEndHour));
    const [breakMinutes, setBreakMinutes] = useState(String(profile.breakMinutesBetweenBlocks));

    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [serverError, setServerError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    function validate(): UpdateProfileRequest | null {
        const errors: Record<string, string> = {};
        const budgetNum = Number(dailyStressBudget);
        const startNum = Number(dayStartHour);
        const endNum = Number(dayEndHour);
        const breakNum = Number(breakMinutes);

        if (!Number.isInteger(budgetNum) || budgetNum < 20 || budgetNum > 500) {
            errors.dailyStressBudget = 'Budget must be an integer between 20 and 500.';
        }

        if (!Number.isInteger(startNum) || startNum < 5 || startNum > 22) {
            errors.dayStartHour = 'Start hour must be between 5 and 22.';
        }

        if (!Number.isInteger(endNum) || endNum < 6 || endNum > 23) {
            errors.dayEndHour = 'End hour must be between 6 and 23.';
        } else if (Number.isInteger(startNum) && endNum <= startNum) {
            errors.dayEndHour = 'End hour must be strictly after start hour.';
        }

        if (!Number.isInteger(breakNum) || breakNum < 0 || breakNum > 60) {
            errors.breakMinutesBetweenBlocks = 'Break must be between 0 and 60 minutes.';
        }

        if (Object.keys(errors).length > 0) {
            setFieldErrors(errors);
            return null;
        }

        setFieldErrors({});
        return {
            dailyStressBudget: budgetNum,
            dayStartHour: startNum,
            dayEndHour: endNum,
            breakMinutesBetweenBlocks: breakNum,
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
                setServerError('Unexpected error while updating profile.');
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
            aria-labelledby="profile-modal-title"
            onClick={onClose}
        >
            <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3 id="profile-modal-title">Stress Budget &amp; Active Hours</h3>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
                        Close
                    </button>
                </div>

                {serverError && (
                    <div className="alert alert-error" role="alert">
                        {serverError}
                    </div>
                )}

                <form onSubmit={handleSubmit} noValidate>
                    <div className="form-grid-2">
                        <div className="form-group">
                            <label htmlFor="prof-budget">Daily Stress Budget *</label>
                            <input
                                id="prof-budget"
                                className="form-control"
                                type="number"
                                min={20}
                                max={500}
                                value={dailyStressBudget}
                                onChange={(e) => setDailyStressBudget(e.target.value)}
                            />
                            <span className="form-hint">Max cognitive stress points allowed per day (20–500).</span>
                            {fieldErrors.dailyStressBudget && (
                                <span className="field-error">{fieldErrors.dailyStressBudget}</span>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="prof-break">Break Between Blocks (min) *</label>
                            <input
                                id="prof-break"
                                className="form-control"
                                type="number"
                                min={0}
                                max={60}
                                step={5}
                                value={breakMinutes}
                                onChange={(e) => setBreakMinutes(e.target.value)}
                            />
                            <span className="form-hint">Minimum buffer around commitments and tasks.</span>
                            {fieldErrors.breakMinutesBetweenBlocks && (
                                <span className="field-error">{fieldErrors.breakMinutesBetweenBlocks}</span>
                            )}
                        </div>
                    </div>

                    <div className="form-grid-2">
                        <div className="form-group">
                            <label htmlFor="prof-start">Active Day Start Hour *</label>
                            <input
                                id="prof-start"
                                className="form-control"
                                type="number"
                                min={5}
                                max={22}
                                value={dayStartHour}
                                onChange={(e) => setDayStartHour(e.target.value)}
                            />
                            {fieldErrors.dayStartHour && (
                                <span className="field-error">{fieldErrors.dayStartHour}</span>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="prof-end">Active Day End Hour *</label>
                            <input
                                id="prof-end"
                                className="form-control"
                                type="number"
                                min={6}
                                max={23}
                                value={dayEndHour}
                                onChange={(e) => setDayEndHour(e.target.value)}
                            />
                            {fieldErrors.dayEndHour && (
                                <span className="field-error">{fieldErrors.dayEndHour}</span>
                            )}
                        </div>
                    </div>

                    <div className="modal-footer">
                        <button type="button" className="btn btn-secondary" onClick={onClose}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={submitting}>
                            {submitting ? 'Saving...' : 'Save Profile'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}