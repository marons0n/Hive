import { Request } from 'express';

/**
 * Returns the authenticated user's ID from the session, or null if not authenticated.
 * Use this at the top of any controller action that requires a logged-in user.
 */
export const requireAuth = (req: Request): number | null => {
    const userId = req.session?.userId;
    return userId ? userId : null;
};
