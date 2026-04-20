/**
 * Centralized API client for the Hive mobile app.
 *
 * Usage:
 *   import api from '@/lib/api';
 *
 *   const data = await api.get('/listings');
 *   const result = await api.post('/listings', { title: 'My Item', ... });
 */

const DEFAULT_ORIGIN =
    typeof window !== 'undefined' && (window as any)?.location?.origin
        ? (window as any).location.origin
        : 'http://localhost:8080';

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL
    ? `${process.env.EXPO_PUBLIC_API_URL}/api/v1`
    : `${DEFAULT_ORIGIN}/api/v1`;

/** The raw origin without the /api/v1 path — used when constructing full URLs (e.g. image uploads). */
export const API_ORIGIN = process.env.EXPO_PUBLIC_API_URL || DEFAULT_ORIGIN;

type RequestOptions = Omit<RequestInit, 'body'> & {
    body?: Record<string, unknown> | FormData;
};

async function request(path: string, options: RequestOptions = {}): Promise<Response> {
    const { body, headers, ...rest } = options;

    const isFormData = body instanceof FormData;

    return fetch(`${API_BASE_URL}${path}`, {
        credentials: 'include',
        headers: {
            ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
            ...headers,
        },
        body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
        ...rest,
    });
}

const api = {
    get: (path: string, options?: Omit<RequestOptions, 'body'>) =>
        request(path, { method: 'GET', ...options }),

    post: (path: string, body?: Record<string, unknown>, options?: RequestOptions) =>
        request(path, { method: 'POST', body, ...options }),

    put: (path: string, body?: Record<string, unknown>, options?: RequestOptions) =>
        request(path, { method: 'PUT', body, ...options }),

    patch: (path: string, body?: Record<string, unknown>, options?: RequestOptions) =>
        request(path, { method: 'PATCH', body, ...options }),

    delete: (path: string, options?: RequestOptions) =>
        request(path, { method: 'DELETE', ...options }),

    /** For multipart/form-data requests (file uploads). */
    upload: (path: string, formData: FormData, options?: RequestOptions) =>
        request(path, { method: 'POST', body: formData, ...options }),
};

export default api;
