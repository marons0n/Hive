import { Expo, ExpoPushMessage } from 'expo-server-sdk';

const expo = new Expo();

export const sendPushNotification = async (pushToken: string | null, messageData: { title: string, body: string, data?: any }) => {
    if (!pushToken) {
        return;
    }

    if (!Expo.isExpoPushToken(pushToken)) {
        console.error(`Push token ${pushToken} is not a valid Expo push token`);
        return;
    }

    const messages: ExpoPushMessage[] = [{
        to: pushToken,
        sound: 'default',
        title: messageData.title,
        body: messageData.body,
        data: messageData.data,
    }];

    try {
        const chunks = expo.chunkPushNotifications(messages);
        const tickets = [];
        for (const chunk of chunks) {
            const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
            tickets.push(...ticketChunk);
        }
        console.log(`[DEBUG] Push notification sent to ${pushToken}. Tickets:`, tickets);
    } catch (error) {
        console.error('Error sending push notification:', error);
    }
};
