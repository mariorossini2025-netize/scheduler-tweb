import type { UserSummaryDto } from '../types/models';
import { addDays, formatWeekRange, getCurrentWeekMonday } from '../utils/dateUtils';

interface NavbarProps {
    user: UserSummaryDto;
    selectedWeek: string;
    onWeekChange: (nextWeekStart: string) => void;
    onLogout: () => void;
}

export function Navbar({ user, selectedWeek, onWeekChange, onLogout }: NavbarProps) {
    const isCoordinator = user.role === 'COORDINATOR';

    return (
        <header className="navbar">
            <div className="navbar-brand">
                <h1 className="navbar-title">Auto-Scheduler</h1>
                <span className={`badge ${isCoordinator ? 'badge-coordinator' : 'badge-user'}`}>
          {isCoordinator ? 'Coordinator / Tutor' : 'Student'}
        </span>
            </div>

            <nav className="navbar-week-nav" aria-label="Week navigation">
                <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onWeekChange(addDays(selectedWeek, -7))}
                >
                    Prev Week
                </button>
                <span className="week-range-label">{formatWeekRange(selectedWeek)}</span>
                <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onWeekChange(getCurrentWeekMonday())}
                >
                    This Week
                </button>
                <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onWeekChange(addDays(selectedWeek, 7))}
                >
                    Next Week
                </button>
            </nav>

            <div className="navbar-user">
                <span className="user-name">{user.fullName}</span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={onLogout}>
                    Logout
                </button>
            </div>
        </header>
    );
}