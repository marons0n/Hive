import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { sessionStorage } from '@/utils/sessionStorage';
import api from '@/lib/api';
import { usePushNotifications } from '@/hooks/usePushNotifications';

type User = {
    firstName?: string;
    lastName?: string;
    university?: string;
    graduationYear?: string;
    email?: string;
    bio?: string;
    profilePictureUrl?: string;
    profilePicture?: string;
    rating?: number;
    totalReviews?: number;
    expoPushToken?: string;
    [key: string]: any;
};

type UserContextType = {
    user: User | null;
    setUser: React.Dispatch<React.SetStateAction<User | null>>;
    loading: boolean;
    refreshUser: () => Promise<void>;
};

const UserContext = createContext<UserContextType>({
    user: null,
    setUser: () => { },
    loading: true,
    refreshUser: async () => { },
});

export const UserProvider = ({ children }: { children: React.ReactNode }) => {
    console.log("User/me endpoint attempted")
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [initialCheckDone, setInitialCheckDone] = useState(false);
    const { expoPushToken } = usePushNotifications();

    const refreshUser = useCallback(async () => {
        try {
            if (!user) setLoading(true);
            const res = await api.get('/users/me');
            if (res.ok) {
                const data = await res.json();
                if (data.user) {
                    setUser(data.user);
                }
            } else {
                console.log('Failed to fetch user', await res.text());
                setUser(null);
                await sessionStorage.deleteItem("userSession");
            }
        } catch (error) {
            console.log('Error fetching user context:', error);
            setUser(null);
            await sessionStorage.deleteItem("userSession");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        refreshUser();
    }, [refreshUser]);

    useEffect(() => {
        if (user && expoPushToken && user.expoPushToken !== expoPushToken.data) {
            api.patch('/users/me', { expoPushToken: expoPushToken.data }).then(async (res) => {
                if (!res.ok) console.log('[DEBUG-TOKEN] Error payload:', await res.text());
                setUser((prev) => prev ? { ...prev, expoPushToken: expoPushToken.data } : null);
            }).catch((err) => console.error('[DEBUG-TOKEN] Patch error:', err));
        }
    }, [user?.id, expoPushToken]);



    return (
        <UserContext.Provider value={{ user, setUser, loading, refreshUser }}>
            {children}
        </UserContext.Provider>
    );
};

export const useUser = () => useContext(UserContext);
