declare module 'expo-server-sdk' {
  export type ExpoPushMessage = {
    to: string;
    sound?: 'default' | null;
    title?: string;
    body?: string;
    data?: any;
  };

  export class Expo {
    constructor(options?: any);

    static isExpoPushToken(token: string): boolean;

    chunkPushNotifications(messages: ExpoPushMessage[]): ExpoPushMessage[][];
    sendPushNotificationsAsync(messages: ExpoPushMessage[]): Promise<any[]>;
  }
}
