import { Request, Response } from 'express';
import prisma from '../utils/prisma';

const requireAuth = (req: Request): number | null => {
  const userId = req.session?.userId;
  return userId ? userId : null;
};

const parsePageSize = (req: Request, defaults: { page: number; size: number }) => {
  const pageRaw = req.query.page;
  const sizeRaw = req.query.size;
  const page = pageRaw === undefined ? defaults.page : Number(pageRaw);
  const size = sizeRaw === undefined ? defaults.size : Number(sizeRaw);

  if (!Number.isInteger(page) || page < 0) return { ok: false as const, error: 'Invalid page' };
  if (!Number.isInteger(size) || size <= 0 || size > 200) return { ok: false as const, error: 'Invalid size' };

  return { ok: true as const, page, size };
};

const sortedPair = (a: number, b: number) => {
  return a < b ? { userAId: a, userBId: b } : { userAId: b, userBId: a };
};

const userDisplay = (u: { id: number; firstName: string; lastName: string; profilePictureUrl: string | null }) => ({
  id: u.id,
  name: `${u.firstName} ${u.lastName}`.trim(),
  profilePicture: u.profilePictureUrl,
});

export const createOrGetConversation = async (req: Request, res: Response) => {
  console.log('[DEBUG] POST /api/v1/conversations endpoint hit');
  try {
    const currentUserId = requireAuth(req);
    console.log(`[DEBUG] Authenticated User ID: ${currentUserId}`);
    if (!currentUserId) return res.status(401).json({ error: 'Unauthorized' });

    const otherUserId = Number(req.body?.otherUserId);
    console.log(`[DEBUG] Attempting to create/get conversation with target User ID: ${otherUserId}`);
    if (!Number.isInteger(otherUserId) || otherUserId <= 0) {
      console.warn('[DEBUG] Failed: Invalid otherUserId provided');
      return res.status(400).json({ error: 'Invalid otherUserId' });
    }
    if (otherUserId === currentUserId) {
      console.warn('[DEBUG] Failed: Attempted to start a thread with themselves');
      return res.status(400).json({ error: 'otherUserId must be different from current user' });
    }

    const other = await prisma.user.findUnique({
      where: { id: otherUserId },
      select: { id: true, firstName: true, lastName: true, profilePictureUrl: true },
    });
    
    if (!other) {
      console.warn(`[DEBUG] Failed: Target User ID ${otherUserId} was not found in DB`);
      return res.status(404).json({ error: 'User not found' });
    }
    console.log(`[DEBUG] Target User found: ${other.firstName} ${other.lastName}`);

    const { userAId, userBId } = sortedPair(currentUserId, otherUserId);
    console.log(`[DEBUG] Ensuring Conversation DB record between userAId: ${userAId} and userBId: ${userBId}`);

    const conversation = await prisma.conversation.upsert({
      where: { userAId_userBId: { userAId, userBId } },
      update: {},
      create: { userAId, userBId },
      include: {
        userA: { select: { id: true, firstName: true, lastName: true, profilePictureUrl: true } },
        userB: { select: { id: true, firstName: true, lastName: true, profilePictureUrl: true } },
        messages: { select: { content: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });
    
    console.log(`[DEBUG] Conversation resolved successfully. Conversation ID: ${conversation.id}`);

    const last = conversation.messages[0] ?? null;
    const unreadCount = await prisma.message.count({
      where: { conversationId: conversation.id, recipientId: currentUserId, isRead: false },
    });

    const otherUser = conversation.userA.id === currentUserId ? conversation.userB : conversation.userA;
    console.log(`[DEBUG] Returning payload for conversation ID: ${conversation.id}`);

    return res.status(201).json({
      id: conversation.id,
      otherUser: userDisplay(otherUser),
      lastMessage: last ? last.content : null,
      lastMessageAt: last ? last.createdAt : null,
      unreadCount,
      createdAt: conversation.createdAt,
    });
  } catch (error) {
    console.error('[DEBUG] Error creating/getting conversation:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const listConversations = async (req: Request, res: Response) => {
  try {
    const currentUserId = requireAuth(req);
    if (!currentUserId) return res.status(401).json({ error: 'Unauthorized' });

    const parsed = parsePageSize(req, { page: 0, size: 20 });
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });

    const { page, size } = parsed;

    const where = {
      OR: [{ userAId: currentUserId }, { userBId: currentUserId }],
    };

    const [totalElements, conversations, totalUnreadCount] = await prisma.$transaction(
      [
        prisma.conversation.count({ where }),
        prisma.conversation.findMany({
          where,
          orderBy: { updatedAt: 'desc' },
          skip: page * size,
          take: size,
          include: {
            userA: { select: { id: true, firstName: true, lastName: true, profilePictureUrl: true } },
            userB: { select: { id: true, firstName: true, lastName: true, profilePictureUrl: true } },
            messages: { select: { content: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 1 },
          },
        }),
        prisma.message.count({ where: { recipientId: currentUserId, isRead: false } }),
      ] as const,
    );

    const conversationIds = conversations.map((c) => c.id);
    const unreadCounts = conversationIds.length
      ? await prisma.message.groupBy({
          by: ['conversationId'],
          where: {
            recipientId: currentUserId,
            isRead: false,
            conversationId: { in: conversationIds },
          },
          _count: { _all: true },
        })
      : [];

    const unreadByConversationId = new Map<number, number>();
    for (const row of unreadCounts) {
      if (row.conversationId !== null) unreadByConversationId.set(row.conversationId, row._count._all);
    }

    const content = conversations.map((c) => {
      const otherUser = c.userA.id === currentUserId ? c.userB : c.userA;
      const last = c.messages[0] ?? null;
      return {
        id: c.id,
        otherUser: userDisplay(otherUser),
        lastMessage: last ? last.content : null,
        lastMessageAt: last ? last.createdAt : null,
        unreadCount: unreadByConversationId.get(c.id) ?? 0,
        createdAt: c.createdAt,
      };
    });

    return res.status(200).json({
      content,
      totalElements,
      totalUnreadCount,
    });
  } catch (error) {
    console.error('Error listing conversations:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getConversationMessages = async (req: Request, res: Response) => {
  try {
    const currentUserId = requireAuth(req);
    if (!currentUserId) return res.status(401).json({ error: 'Unauthorized' });

    const conversationId = Number(req.params.conversationId);
    if (!Number.isInteger(conversationId) || conversationId <= 0) {
      return res.status(400).json({ error: 'Invalid conversationId' });
    }

    const parsed = parsePageSize(req, { page: 0, size: 50 });
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });
    const { page, size } = parsed;

    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { id: true, userAId: true, userBId: true },
    });
    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });

    const isParticipant = conversation.userAId === currentUserId || conversation.userBId === currentUserId;
    if (!isParticipant) return res.status(403).json({ error: 'Forbidden' });

    const [totalElements, messages] = await prisma.$transaction([
      prisma.message.count({ where: { conversationId } }),
      prisma.message.findMany({
        where: { conversationId },
        orderBy: { createdAt: 'asc' },
        skip: page * size,
        take: size,
        include: { sender: { select: { firstName: true, lastName: true } } },
      }),
    ]);

    return res.status(200).json({
      content: messages.map((m) => ({
        id: m.id,
        conversationId: m.conversationId,
        senderId: m.senderId,
        senderName: `${m.sender.firstName} ${m.sender.lastName}`.trim(),
        content: m.content,
        isRead: m.isRead,
        createdAt: m.createdAt,
        type: m.type,
        offerId: m.offerId,
      })),
      totalElements,
    });
  } catch (error) {
    console.error('Error fetching conversation messages:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const sendConversationMessage = async (req: Request, res: Response) => {
  try {
    const currentUserId = requireAuth(req);
    if (!currentUserId) return res.status(401).json({ error: 'Unauthorized' });

    const conversationId = Number(req.params.conversationId);
    if (!Number.isInteger(conversationId) || conversationId <= 0) {
      return res.status(400).json({ error: 'Invalid conversationId' });
    }

    const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
    if (!content) return res.status(400).json({ error: 'Message content is required' });

    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { id: true, userAId: true, userBId: true },
    });
    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });

    if (conversation.userAId !== currentUserId && conversation.userBId !== currentUserId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const recipientId = conversation.userAId === currentUserId ? conversation.userBId : conversation.userAId;

    const created = await prisma.$transaction(async (tx) => {
      const msg = await tx.message.create({
        data: {
          conversationId: conversation.id,
          senderId: currentUserId,
          recipientId,
          content,
          isRead: false,
        },
      });
      await tx.conversation.update({ where: { id: conversation.id }, data: { updatedAt: new Date() } });
      return msg;
    });

    return res.status(201).json({
      id: created.id,
      conversationId: created.conversationId,
      senderId: created.senderId,
      content: created.content,
      isRead: created.isRead,
      createdAt: created.createdAt,
      type: created.type,
      offerId: created.offerId,
    });
  } catch (error) {
    console.error('Error sending conversation message:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const markConversationRead = async (req: Request, res: Response) => {
  try {
    const currentUserId = requireAuth(req);
    if (!currentUserId) return res.status(401).json({ error: 'Unauthorized' });

    const conversationId = Number(req.params.conversationId);
    if (!Number.isInteger(conversationId) || conversationId <= 0) {
      return res.status(400).json({ error: 'Invalid conversationId' });
    }

    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { id: true, userAId: true, userBId: true },
    });
    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });

    if (conversation.userAId !== currentUserId && conversation.userBId !== currentUserId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const result = await prisma.message.updateMany({
      where: {
        conversationId,
        recipientId: currentUserId,
        isRead: false,
      },
      data: { isRead: true },
    });

    return res.status(200).json({ markedCount: result.count });
  } catch (error) {
    console.error('Error marking messages as read:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
