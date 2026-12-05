import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError, authApi } from '../api/client';
import type { LoginResponse } from '../types/models';

interface LoginViewProps {
    onLoginSuccess: (session: LoginResponse) => void;
}

interface DemoAccount {
    label: string;
    username: string;
    password: string;
    roleTag: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
    { label: 'Luca Bianchi (Student 1)', username: 'student1', password: 'stud123', roleTag: 'USER' },
    { label: 'Giulia Rossi (Student 2)', username: 'student2', password: 'stud123', roleTag: 'USER' },
    { label: 'Prof. Marco Ferri (Tutor)', username: 'coordinator1', password: 'coord123', roleTag: 'COORDINATOR' },
];

export function LoginView({ onLoginSuccess }: LoginViewProps) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [serverError, setServerError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setServerError(null);

        const nextErrors: Record<string, string> = {};
        if (!username.trim()) {
            nextErrors.username = 'Username is required.';
        }
        if (!password) {
            nextErrors.password = 'Password is required.';
        }

        if (Object.keys(nextErrors).length > 0) {
            setFieldErrors(nextErrors);
            return;
        }

        setFieldErrors({});
        setSubmitting(true);

        try {
            const response = await authApi.login({ username: username.trim(), password });
            onLoginSuccess(response);
        } catch (err) {
            if (err instanceof ApiError) {
                setServerError(err.message);
                if (Object.keys(err.fieldErrors).length > 0) {
                    setFieldErrors(err.fieldErrors);
                }
            } else {
                setServerError('Unexpected login error. Please try again.');
            }
        } finally {
            setSubmitting(false);
        }
    }

    function fillDemoAccount(account: DemoAccount) {
        setUsername(account.username);
        setPassword(account.password);
        setFieldErrors({});
        setServerError(null);
    }

    return (
        <main className="login-shell">
            <section className="card login-card" aria-labelledby="login-heading">
                <div className="login-header">
                    <h1 id="login-heading">Auto-Scheduler</h1>
                    <p>Stress-aware weekly planning for university students and academic tutors.</p>
                </div>

                {serverError && (
                    <div className="alert alert-error" role="alert">
                        {serverError}
                    </div>
                )}

                <form onSubmit={handleSubmit} noValidate>
                    <div className="form-group">
                        <label htmlFor="login-username">Username</label>
                        <input
                            id="login-username"
                            className="form-control"
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            autoComplete="username"
                            placeholder="e.g. student1"
                        />
                        {fieldErrors.username && <span className="field-error">{fieldErrors.username}</span>}
                    </div>

                    <div className="form-group">
                        <label htmlFor="login-password">Password</label>
                        <input
                            id="login-password"
                            className="form-control"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="current-password"
                            placeholder="Enter password"
                        />
                        {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
                    </div>

                    <button className="btn btn-primary" type="submit" disabled={submitting} style={{ width: '100%' }}>
                        {submitting ? 'Signing in...' : 'Sign in'}
                    </button>
                </form>

                <div className="demo-accounts">
                    <p className="demo-accounts-title">Quick Demo Accounts</p>
                    <div className="demo-account-buttons">
                        {DEMO_ACCOUNTS.map((acc) => (
                            <button
                                key={acc.username}
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => fillDemoAccount(acc)}
                            >
                                {acc.label}
                            </button>
                        ))}
                    </div>
                </div>
            </section>
        </main>
    );
}