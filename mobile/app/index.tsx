import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { sessionStorage } from '@/utils/sessionStorage';

export default function Index() {
    const [status, setStatus] = useState<"loading" | "auth" | "unauth">("loading");

    useEffect(() => {
        sessionStorage.getItem("userSession")
            .then((session) => {
                setStatus(session ? "auth" : "unauth");
            })
            .catch(() => setStatus("unauth"));
    }, []);

    if (status === "loading") {
        return (
            <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
                <ActivityIndicator size="large" color="#F4B400" />
            </View>
        );
    }

    return <Redirect href={status === "auth" ? "/(tabs)/home" : "/splash"} />;
}
