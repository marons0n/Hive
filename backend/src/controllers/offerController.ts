import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import { OfferStatus, ListingStatus, MessageType } from '@prisma/client';

const requireAuth = (req: Request): number | null => {
  const userId = req.session?.userId;
  return userId ? userId : null;
};

const sortedPair = (a: number, b: number) => {
  return a < b ? { userAId: a, userBId: b } : { userAId: b, userBId: a };
};

export const createOffer = async (req: Request, res: Response) => {
  try {
    const currentUserId = requireAuth(req);
    if (!currentUserId) return res.status(401).json({ error: 'Unauthorized' });

    const { listingId, offeredPrice, offeredListingId, message } = req.body;

    if (!listingId) return res.status(400).json({ error: 'listingId is required' });

    const listing = await prisma.listing.findUnique({ where: { id: Number(listingId) } });
    if (!listing) return res.status(404).json({ error: 'Listing not found' });
    if (listing.userId === currentUserId) return res.status(400).json({ error: 'Cannot make offer on own listing' });
    if (listing.status !== ListingStatus.ACTIVE) return res.status(400).json({ error: 'Listing is not active' });

    const sellerId = listing.userId;

    const offer = await prisma.$transaction(async (tx) => {
      // 1. Create the offer
      const newOffer = await tx.offer.create({
        data: {
          listingId: listing.id,
          buyerId: currentUserId,
          sellerId,
          offeredPrice: offeredPrice ? Number(offeredPrice) : null,
          offeredListingId: offeredListingId ? Number(offeredListingId) : null,
          status: OfferStatus.PENDING,
        },
      });

      // 2. Ensure a conversation exists
      const { userAId, userBId } = sortedPair(currentUserId, sellerId);
      const conversation = await tx.conversation.upsert({
        where: { userAId_userBId: { userAId, userBId } },
        update: {},
        create: { userAId, userBId },
      });

      // 3. Create a message containing the interactive module trigger
      let content = message || `Incoming offer for ${listing.title}`;
      if (offeredPrice) content = `Offer: $${offeredPrice} for ${listing.title}`;

      await tx.message.create({
        data: {
          conversationId: conversation.id,
          senderId: currentUserId,
          recipientId: sellerId,
          listingId: listing.id,
          offerId: newOffer.id,
          type: MessageType.OFFER_INITIATED,
          content,
          isRead: false,
        },
      });

      await tx.conversation.update({ where: { id: conversation.id }, data: { updatedAt: new Date() } });

      return newOffer;
    });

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

    const offerId = Number(req.params.offerId);
    if (!offerId) return res.status(400).json({ error: 'offerId is required' });

    const { action, newPrice, message } = req.body;
    if (!['ACCEPT', 'COUNTER', 'REJECT'].includes(action)) {
      return res.status(400).json({ error: 'Invalid action. Must be ACCEPT, COUNTER, or REJECT' });
    }

    const offer = await prisma.offer.findUnique({ where: { id: offerId }, include: { listing: true } });
    if (!offer) return res.status(404).json({ error: 'Offer not found' });

    const isBuyer = offer.buyerId === currentUserId;
    const isSeller = offer.sellerId === currentUserId;

    if (!isBuyer && !isSeller) return res.status(403).json({ error: 'Forbidden' });

    if (offer.status === OfferStatus.ACCEPTED || offer.status === OfferStatus.COMPLETED || offer.status === OfferStatus.CANCELLED) {
      return res.status(400).json({ error: 'Offer is no longer active' });
    }

    const recipientId = isBuyer ? offer.sellerId : offer.buyerId;

    const updatedOffer = await prisma.$transaction(async (tx) => {
      let newStatus: OfferStatus = offer.status;
      let msgType: MessageType = MessageType.TEXT;
      let msgContent = message || '';

      if (action === 'ACCEPT') {
        newStatus = OfferStatus.ACCEPTED;
        msgType = MessageType.OFFER_ACCEPTED;
        msgContent = msgContent || 'Offer accepted! Please coordinate a meetup.';
        
        // Move listing to PENDING
        await tx.listing.update({
          where: { id: offer.listingId },
          data: { status: ListingStatus.PENDING },
        });

      } else if (action === 'REJECT') {
        newStatus = OfferStatus.REJECTED;
        msgType = MessageType.OFFER_REJECTED;
        msgContent = msgContent || 'Offer declined.';
      } else if (action === 'COUNTER') {
        if (!newPrice) throw new Error('newPrice is required for COUNTER action');
        newStatus = OfferStatus.COUNTERED;
        msgType = MessageType.OFFER_COUNTERED;
        msgContent = msgContent || `Counter Offer: $${newPrice}`;

        // Update the offer price
        await tx.offer.update({
          where: { id: offerId },
          data: { offeredPrice: newPrice },
        });
      }

      const returnedOffer = await tx.offer.update({
        where: { id: offerId },
        data: { status: newStatus },
      });

      // Send the state-update message
      const { userAId, userBId } = sortedPair(currentUserId, recipientId);
      const conversation = await tx.conversation.upsert({
        where: { userAId_userBId: { userAId, userBId } },
        update: {},
        create: { userAId, userBId },
      });

      await tx.message.create({
        data: {
          conversationId: conversation.id,
          senderId: currentUserId,
          recipientId,
          listingId: offer.listingId,
          offerId: returnedOffer.id,
          type: msgType,
          content: msgContent,
          isRead: false,
        },
      });

      await tx.conversation.update({ where: { id: conversation.id }, data: { updatedAt: new Date() } });

      return returnedOffer;
    });

    return res.status(200).json(updatedOffer);
  } catch (error: any) {
    if (error.message === 'newPrice is required for COUNTER action') {
      return res.status(400).json({ error: error.message });
    }
    console.error('Error responding to offer:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const completeOffer = async (req: Request, res: Response) => {
  try {
    const currentUserId = requireAuth(req);
    if (!currentUserId) return res.status(401).json({ error: 'Unauthorized' });

    const offerId = Number(req.params.offerId);
    
    const offer = await prisma.offer.findUnique({ where: { id: offerId } });
    if (!offer) return res.status(404).json({ error: 'Offer not found' });
    
    if (offer.status !== OfferStatus.ACCEPTED) {
      return res.status(400).json({ error: 'Only accepted offers can be completed' });
    }

    if (offer.buyerId !== currentUserId && offer.sellerId !== currentUserId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const updated = await prisma.$transaction(async (tx) => {
      // Mark listing as sold
      await tx.listing.update({
        where: { id: offer.listingId },
        data: { status: ListingStatus.SOLD, soldAt: new Date() },
      });

      // Mark offer as completed
      const completedOffer = await tx.offer.update({
        where: { id: offerId },
        data: { status: OfferStatus.COMPLETED },
      });

      const recipientId = offer.sellerId === currentUserId ? offer.buyerId : offer.sellerId;
      const { userAId, userBId } = sortedPair(currentUserId, recipientId);
      
      const conversation = await tx.conversation.findUnique({
        where: { userAId_userBId: { userAId, userBId } }
      });

      if (conversation) {
        await tx.message.create({
            data: {
              conversationId: conversation.id,
              senderId: currentUserId,
              recipientId,
              listingId: offer.listingId,
              offerId: offer.id,
              type: MessageType.SALE_COMPLETED,
              content: 'Sale successfully completed!',
              isRead: false,
            },
        });
        await tx.conversation.update({ where: { id: conversation.id }, data: { updatedAt: new Date() } });
      }

      return completedOffer;
    });

    return res.status(200).json(updated);
  } catch (error) {
    console.error('Error completing offer:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getOffer = async (req: Request, res: Response) => {
  try {
    const currentUserId = requireAuth(req);
    if (!currentUserId) return res.status(401).json({ error: 'Unauthorized' });

    const offerId = Number(req.params.offerId);
    if (!offerId) return res.status(400).json({ error: 'offerId is required' });

    const offer = await prisma.offer.findUnique({
      where: { id: offerId },
      include: {
        listing: { select: { id: true, title: true, price: true, status: true } },
        buyer: { select: { id: true, firstName: true, lastName: true } },
        seller: { select: { id: true, firstName: true, lastName: true } }
      }
    });

    if (!offer) return res.status(404).json({ error: 'Offer not found' });

    if (offer.buyerId !== currentUserId && offer.sellerId !== currentUserId) {
      return res.status(403).json({ error: 'Forbidden. You are not a participant in this offer.' });
    }

    return res.status(200).json(offer);
  } catch (error) {
    console.error('Error getting offer:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
