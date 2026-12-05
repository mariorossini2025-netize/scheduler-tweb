import type { DayOfWeek } from '../types/models';

export const ALL_DAYS: DayOfWeek[] = [
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
    'SATURDAY',
    'SUNDAY',
];

export const DAY_SHORT_LABELS: Record<DayOfWeek, string> = {
    MONDAY: 'Mon',
    TUESDAY: 'Tue',
    WEDNESDAY: 'Wed',
    THURSDAY: 'Thu',
    FRIDAY: 'Fri',
    SATURDAY: 'Sat',
    SUNDAY: 'Sun',
};

export function toIsoDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

export function parseIsoDate(isoDate: string): Date {
    const [year, month, day] = isoDate.split('-').map(Number);
    return new Date(year, month - 1, day);
}

export function getCurrentWeekMonday(): string {
    const today = new Date();
    const jsDay = today.getDay(); // 0 = Sun, 1 = Mon, ...
    const diffToMonday = jsDay === 0 ? -6 : 1 - jsDay;
    const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() + diffToMonday);
    return toIsoDate(monday);
}

export function addDays(isoDate: string, days: number): string {
    const d = parseIsoDate(isoDate);
    d.setDate(d.getDate() + days);
    return toIsoDate(d);
}

export function formatWeekRange(weekStart: string): string {
    const start = parseIsoDate(weekStart);
    const end = parseIsoDate(addDays(weekStart, 6));
    const fmt = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short' });
    return `${fmt.format(start)} – ${fmt.format(end)} ${end.getFullYear()}`;
}

export function formatShortDate(isoDate: string): string {
    const date = parseIsoDate(isoDate);
    return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short' }).format(date);
}

export function formatTime(timeStr: string): string {
    // Converts "09:30:00" or "09:30" into "09:30"
    return timeStr.slice(0, 5);
}