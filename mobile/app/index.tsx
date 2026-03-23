import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { View, ActivityIndicator } from 'react-native';

export default function Index() {
    const [status, setStatus] = useState<"loading" | "auth" | "unauth">("loading");

    useEffect(() => {
        SecureStore.getItemAsync("userSession")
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
