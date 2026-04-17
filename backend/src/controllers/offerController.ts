import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import { requireAuth } from '../utils/auth';
import { sendPushNotification } from '../services/pushNotificationService';

export const createOffer = async (req: Request, res: Response) => {
  try {
    const currentUserId = requireAuth(req);
    if (!currentUserId) return res.status(401).json({ error: 'Unauthorized' });

    const { listingId, offeredPrice, message } = req.body;

    if (!listingId || !message) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const listing = await prisma.listing.findUnique({ where: { id: listingId } });
    if (!listing) return res.status(404).json({ error: 'Listing not found' });

    const sellerId = listing.userId;
    if (sellerId === currentUserId) {
      return res.status(400).json({ error: 'Cannot make an offer on your own listing' });
    }

    // Create the offer
    const offer = await prisma.offer.create({
      data: {
        listingId,
        buyerId: currentUserId,
        sellerId,
        offeredPrice: offeredPrice ? parseFloat(offeredPrice) : null,
        status: 'PENDING'
      }
    });

    // Find conversation
    let conversation = await prisma.conversation.findFirst({
      where: {
        OR: [
          { userAId: currentUserId, userBId: sellerId },
          { userAId: sellerId, userBId: currentUserId }
        ]
      }
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          userAId: currentUserId,
          userBId: sellerId
        }
      });
    }

    // Create message with type 'OFFER'
    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderId: currentUserId,
        recipientId: sellerId,
        listingId,
        content: message,
        type: 'OFFER',
        offerId: offer.id
      }
    });

    const [sender, recipient] = await Promise.all([
      prisma.user.findUnique({ where: { id: currentUserId }, select: { firstName: true } }),
      prisma.user.findUnique({ where: { id: sellerId }, select: { expoPushToken: true } })
    ]);

    if (recipient?.expoPushToken && sender) {
      sendPushNotification(recipient.expoPushToken, {
        title: `New Offer from ${sender.firstName}`,
        body: message,
        data: { url: `/chat/${conversation.id}` }
      });
    }

    return res.status(201).json(offer);
  } catch (error) {
    console.error('Error creating offer:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const respondToOffer = async (req: Request, res: Response) => {
  try {
    const currentUserId = requireAuth(req);
    if (!currentUserId) return res.status(401).json({ error: 'Unauthorized' });

    const offerId = parseInt(req.params.offerId as string);
    if (isNaN(offerId)) return res.status(400).json({ error: 'Invalid offer ID' });

    const { action, newPrice } = req.body;

    const offer = await prisma.offer.findUnique({ where: { id: offerId } });
    if (!offer) return res.status(404).json({ error: 'Offer not found' });

    if (offer.buyerId !== currentUserId && offer.sellerId !== currentUserId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    let updateData: any = {};
    let newMessageContent = '';

    if (action === 'ACCEPT') {
        updateData.status = 'ACCEPTED';
        newMessageContent = 'Offer Accepted';
    } else if (action === 'REJECT') {
        updateData.status = 'REJECTED';
        newMessageContent = 'Offer Declined';
    } else if (action === 'COUNTER') {
        updateData.status = 'COUNTERED';
        if (newPrice !== undefined) {
             updateData.offeredPrice = parseFloat(newPrice);
        }
        newMessageContent = 'Counter Offer';
    } else {
        return res.status(400).json({ error: 'Invalid action' });
    }

    const updatedOffer = await prisma.offer.update({
      where: { id: offerId },
      data: updateData
    });

    const conversation = await prisma.conversation.findFirst({
      where: {
        OR: [
          { userAId: offer.buyerId, userBId: offer.sellerId },
          { userAId: offer.sellerId, userBId: offer.buyerId }
        ]
      }
    });

    if (conversation) {
        await prisma.message.create({
            data: {
                conversationId: conversation.id,
                senderId: currentUserId,
                recipientId: currentUserId === offer.sellerId ? offer.buyerId : offer.sellerId,
                listingId: offer.listingId,
                content: newMessageContent,
                type: 'OFFER',
                offerId: offer.id
            }
        });

        const recipientId = currentUserId === offer.sellerId ? offer.buyerId : offer.sellerId;
        const [sender, recipient] = await Promise.all([
            prisma.user.findUnique({ where: { id: currentUserId }, select: { firstName: true } }),
            prisma.user.findUnique({ where: { id: recipientId }, select: { expoPushToken: true } })
        ]);

        if (recipient?.expoPushToken && sender) {
            sendPushNotification(recipient.expoPushToken, {
                title: 'Offer Update',
                body: `${sender.firstName} responded: ${newMessageContent}`,
                data: { url: `/chat/${conversation.id}` }
            });
        }
    }

    return res.status(200).json(updatedOffer);
  } catch (error: any) {
    console.error('Error responding to offer:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const completeOffer = async (req: Request, res: Response) => {
  try {
    const currentUserId = requireAuth(req);
    if (!currentUserId) return res.status(401).json({ error: 'Unauthorized' });

    const offerId = parseInt(req.params.offerId as string);
    if (isNaN(offerId)) return res.status(400).json({ error: 'Invalid offer ID' });

    const offer = await prisma.offer.findUnique({ where: { id: offerId } });
    if (!offer) return res.status(404).json({ error: 'Offer not found' });

    if (offer.sellerId !== currentUserId) {
        return res.status(403).json({ error: 'Forbidden. Only the seller can complete the offer.' });
    }

    const updatedOffer = await prisma.offer.update({
      where: { id: offerId },
      data: { status: 'COMPLETED' }
    });

    await prisma.listing.update({
      where: { id: offer.listingId },
      data: { status: 'SOLD', soldAt: new Date() }
    });

    return res.status(200).json(updatedOffer);
  } catch (error) {
    console.error('Error completing offer:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getOffer = async (req: Request, res: Response) => {
  try {
    const currentUserId = requireAuth(req);
    if (!currentUserId) return res.status(401).json({ error: 'Unauthorized' });

    const offerId = parseInt(req.params.offerId as string);
    if (isNaN(offerId)) return res.status(400).json({ error: 'Invalid offer ID' });

    const offer = await prisma.offer.findUnique({
      where: { id: offerId },
      include: {
        listing: {
          select: { title: true }
        }
      }
    });

    if (!offer) return res.status(404).json({ error: 'Offer not found' });

    if (offer.buyerId !== currentUserId && offer.sellerId !== currentUserId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    return res.status(200).json(offer);
  } catch (error) {
    console.error('Error getting offer:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
