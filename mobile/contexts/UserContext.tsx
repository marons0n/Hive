import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { API_ORIGIN } from '@/constants/api';
import { sessionStorage } from '@/utils/sessionStorage';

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

    const refreshUser = useCallback(async () => {
        try {
            setLoading(true);
            const res = await fetch(`${API_ORIGIN}/api/v1/users/me`, { credentials: 'include' });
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



    return (
        <UserContext.Provider value={{ user, setUser, loading, refreshUser }}>
            {children}
        </UserContext.Provider>
    );
};

export const useUser = () => useContext(UserContext);
