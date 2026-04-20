import prisma from './src/utils/prisma';
import { sendPushNotification } from './src/services/pushNotificationService';

async function main() {
    const sender = await prisma.user.findFirst({
        where: { firstName: 'John', lastName: 'Doe' },
    });
    if (!sender) {
        console.error('Sender "John Doe" not found in the database.');
        process.exit(1);
    }

    const recipient = await prisma.user.findFirst({
        where: { firstName: 'Matt', lastName: 'Aronson' },
    });
    if (!recipient) {
        console.error('Recipient "Matt Aronson" not found in the database.');
        process.exit(1);
    }
    if (!recipient.expoPushToken) {
        console.error(`Matt Aronson (id=${recipient.id}) has no expoPushToken registered. Log into the mobile app first.`);
        process.exit(1);
    }

    const userAId = Math.min(sender.id, recipient.id);
    const userBId = Math.max(sender.id, recipient.id);

    const conversation = await prisma.conversation.upsert({
        where: { userAId_userBId: { userAId, userBId } },
        update: {},
        create: { userAId, userBId },
    });

    const content = "Hey! Is this item still available? I'm interested in buying it today.";

    await prisma.$transaction(async (tx) => {
        await tx.message.create({
            data: {
                conversationId: conversation.id,
                senderId: sender.id,
                recipientId: recipient.id,
                content,
                isRead: false,
            },
        });
        await tx.conversation.update({
            where: { id: conversation.id },
            data: { updatedAt: new Date() },
        });
    });

    console.log(`Message saved. Sending push notification to ${recipient.firstName} ${recipient.lastName}...`);

    await sendPushNotification(recipient.expoPushToken, {
        title: `New Message from ${sender.firstName}`,
        body: content,
        data: { url: `/chat/${conversation.id}`, senderId: sender.id, conversationId: conversation.id },
    });

    console.log('Done.');
    await prisma.$disconnect();
}

main().catch(async (err) => {
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
});
