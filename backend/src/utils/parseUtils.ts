import { Request } from 'express';

/**
 * Coerces a value to boolean. Accepts actual booleans, the strings "true"/"false",
 * and the numbers 1/0. Returns null when the value cannot be interpreted.
 */
export const parseBoolean = (value: unknown): boolean | null => {
    if (value === true || value === false) return value;
    if (typeof value === 'string') {
        const v = value.trim().toLowerCase();
        if (v === 'true') return true;
        if (v === 'false') return false;
    }
    if (typeof value === 'number') {
        if (value === 1) return true;
        if (value === 0) return false;
    }
    return null;
};

/**
 * Parses a category IDs value that may arrive as an array, a comma-separated string,
 * or a single numeric value. Returns null when the input is unusable.
 */
export const parseCategoryIds = (value: unknown): number[] | null => {
    if (Array.isArray(value)) {
        return value.map((v) => Number(v)).filter((n) => Number.isFinite(n));
    }
    if (typeof value === 'string') {
        return value
            .split(',')
            .map((v) => Number(v.trim()))
            .filter((n) => Number.isFinite(n));
    }
    return null;
};

/**
 * Parses `page` and `size` query parameters with configurable defaults and validation.
 * Returns { ok: false, error } on invalid input, or { ok: true, page, size } on success.
 */
export const parsePageSize = (
    req: Request,
    defaults: { page: number; size: number },
): { ok: true; page: number; size: number } | { ok: false; error: string } => {
    const pageRaw = req.query.page;
    const sizeRaw = req.query.size;
    const page = pageRaw === undefined ? defaults.page : Number(pageRaw);
    const size = sizeRaw === undefined ? defaults.size : Number(sizeRaw);

    if (!Number.isInteger(page) || page < 0) return { ok: false, error: 'Invalid page' };
    if (!Number.isInteger(size) || size <= 0 || size > 200) return { ok: false, error: 'Invalid size' };

    return { ok: true, page, size };
};
