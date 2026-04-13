import { Request, Response } from 'express';

const requireAuth = (req: Request): number | null => {
  const userId = req.session?.userId;
  return userId ? userId : null;
};

const notImplemented = (res: Response) => {
  return res.status(501).json({ error: 'Offers are not implemented in this backend build.' });
};

export const createOffer = async (req: Request, res: Response) => {
  try {
    const currentUserId = requireAuth(req);
    if (!currentUserId) return res.status(401).json({ error: 'Unauthorized' });

    return notImplemented(res);
  } catch (error) {
    console.error('Error creating offer:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const respondToOffer = async (req: Request, res: Response) => {
  try {
    const currentUserId = requireAuth(req);
    if (!currentUserId) return res.status(401).json({ error: 'Unauthorized' });

    return notImplemented(res);
  } catch (error: any) {
    console.error('Error responding to offer:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const completeOffer = async (req: Request, res: Response) => {
  try {
    const currentUserId = requireAuth(req);
    if (!currentUserId) return res.status(401).json({ error: 'Unauthorized' });

    return notImplemented(res);
  } catch (error) {
    console.error('Error completing offer:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getOffer = async (req: Request, res: Response) => {
  try {
    const currentUserId = requireAuth(req);
    if (!currentUserId) return res.status(401).json({ error: 'Unauthorized' });

    return notImplemented(res);
  } catch (error) {
    console.error('Error getting offer:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
