import type {
    ApiErrorResponse,
    BlockStatus,
    FixedCommitmentDto,
    FixedCommitmentRequest,
    LoginRequest,
    LoginResponse,
    ScheduledBlockDto,
    ScheduleRunLogDto,
    SchedulingProfileDto,
    SupervisedUserOverviewDto,
    TaskCategoryDto,
    TaskDto,
    TaskRequest,
    TaskStatus,
    UpdateProfileRequest,
    UserSummaryDto,
    WeeklyScheduleResponse,
} from '../types/models';

const API_BASE_URL = 'http://localhost:8080/api';
const TOKEN_STORAGE_KEY = 'autoscheduler_auth_token';

export class ApiError extends Error {
    readonly status: number;
    readonly fieldErrors: Record<string, string>;

    constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.fieldErrors = fieldErrors;
    }
}

export function getStoredToken(): string | null {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
    if (token) {
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
}

interface RequestOptions {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    token?: string | null;
}

async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const headers: Record<string, string> = {
        Accept: 'application/json',
    };

    const effectiveToken = options.token !== undefined ? options.token : getStoredToken();
    if (effectiveToken) {
        headers['X-Auth-Token'] = effectiveToken;
    }

    let serializedBody: string | undefined;
    if (options.body !== undefined) {
        headers['Content-Type'] = 'application/json';
        serializedBody = JSON.stringify(options.body);
    }

    let response: Response;
    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            method: options.method ?? 'GET',
            headers,
            body: serializedBody,
        });
    } catch {
        throw new ApiError(0, 'Unable to reach the server. Check that Spring Boot is running on port 8080.');
    }

    // fetch() does not reject on 4xx/5xx: check response.ok explicitly
    if (!response.ok) {
        let message = `Request failed with status ${response.status}`;
        let fieldErrors: Record<string, string> = {};

        try {
            const errorData = (await response.json()) as Partial<ApiErrorResponse>;
            if (errorData.message) {
                message = errorData.message;
            }
            if (errorData.fieldErrors) {
                fieldErrors = errorData.fieldErrors;
            }
        } catch {
            // Response body was not JSON; keep fallback message
        }

        if (response.status === 404 && message.startsWith('Request failed')) {
            message = 'The requested resource was not found (404).';
        }

        throw new ApiError(response.status, message, fieldErrors);
    }

    if (response.status === 204) {
        return undefined as T;
    }

    return (await response.json()) as T;
}

export const authApi = {
    login: (payload: LoginRequest) =>
        apiRequest<LoginResponse>('/auth/login', { method: 'POST', body: payload, token: null }),

    logout: () => apiRequest<void>('/auth/logout', { method: 'POST' }),

    me: () => apiRequest<UserSummaryDto>('/auth/me'),
};

export const planningApi = {
    getCategories: () => apiRequest<TaskCategoryDto[]>('/categories'),

    getProfile: () => apiRequest<SchedulingProfileDto>('/profile'),

    updateProfile: (payload: UpdateProfileRequest) =>
        apiRequest<SchedulingProfileDto>('/profile', { method: 'PUT', body: payload }),

    getTasks: (filters?: { status?: TaskStatus; categoryId?: number; mandatory?: boolean }) => {
        const params = new URLSearchParams();
        if (filters?.status) params.set('status', filters.status);
        if (filters?.categoryId !== undefined) params.set('categoryId', String(filters.categoryId));
        if (filters?.mandatory !== undefined) params.set('mandatory', String(filters.mandatory));
        const qs = params.toString();
        return apiRequest<TaskDto[]>(`/tasks${qs ? `?${qs}` : ''}`);
    },

    createTask: (payload: TaskRequest) =>
        apiRequest<TaskDto>('/tasks', { method: 'POST', body: payload }),

    updateTask: (id: number, payload: TaskRequest) =>
        apiRequest<TaskDto>(`/tasks/${id}`, { method: 'PUT', body: payload }),

    deleteTask: (id: number) => apiRequest<void>(`/tasks/${id}`, { method: 'DELETE' }),

    getCommitments: (weekStart?: string) => {
        const qs = weekStart ? `?weekStart=${encodeURIComponent(weekStart)}` : '';
        return apiRequest<FixedCommitmentDto[]>(`/commitments${qs}`);
    },

    createCommitment: (payload: FixedCommitmentRequest) =>
        apiRequest<FixedCommitmentDto>('/commitments', { method: 'POST', body: payload }),

    deleteCommitment: (id: number) =>
        apiRequest<void>(`/commitments/${id}`, { method: 'DELETE' }),
};

export const scheduleApi = {
    getWeeklySchedule: (weekStart: string) =>
        apiRequest<WeeklyScheduleResponse>(`/schedule?weekStart=${encodeURIComponent(weekStart)}`),

    generateSchedule: (weekStart: string) =>
        apiRequest<WeeklyScheduleResponse>('/schedule/generate', {
            method: 'POST',
            body: { weekStart },
        }),

    updateBlockStatus: (blockId: number, status: BlockStatus) =>
        apiRequest<ScheduledBlockDto>(`/schedule/blocks/${blockId}/status`, {
            method: 'PATCH',
            body: { status },
        }),

    getLogs: () => apiRequest<ScheduleRunLogDto[]>('/schedule/logs'),
};

export const coordinatorApi = {
    getSupervisedUsers: (weekStart: string) =>
        apiRequest<SupervisedUserOverviewDto[]>(
            `/coordinator/users?weekStart=${encodeURIComponent(weekStart)}`
        ),

    getUserSchedule: (userId: number, weekStart: string) =>
        apiRequest<WeeklyScheduleResponse>(
            `/coordinator/users/${userId}/schedule?weekStart=${encodeURIComponent(weekStart)}`
        ),

    generateUserSchedule: (userId: number, weekStart: string) =>
        apiRequest<WeeklyScheduleResponse>(`/coordinator/users/${userId}/schedule/generate`, {
            method: 'POST',
            body: { weekStart },
        }),

    assignMandatoryTask: (userId: number, payload: TaskRequest) =>
        apiRequest<TaskDto>(`/coordinator/users/${userId}/tasks`, {
            method: 'POST',
            body: payload,
        }),

    assignMandatoryCommitment: (userId: number, payload: FixedCommitmentRequest) =>
        apiRequest<FixedCommitmentDto>(`/coordinator/users/${userId}/commitments`, {
            method: 'POST',
            body: payload,
        }),

    deleteMandatoryItem: (type: 'task' | 'commitment', id: number) =>
        apiRequest<void>(`/coordinator/items/${type}/${id}`, { method: 'DELETE' }),
};