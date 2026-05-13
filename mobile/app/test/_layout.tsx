import { useEffect, useState } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { Slot, router } from "expo-router";
import * as SecureStore from "expo-secure-store";

export default function UsersLayout() {
    const [checking, setChecking] = useState(true);

    useEffect(() => {
        const checkAuth = async () => {
            try {
                const token = await SecureStore.getItemAsync("userToken");
                if (!token) {
                    router.replace("/login");
                    return;
                }
                setChecking(false);
            } catch (error) {
                router.replace("/login");
            }
        };

        checkAuth();
    }, []);

    if (checking) {
        return (
            <View>
                <ActivityIndicator size="large" color="#111" />
            </View>
        );
    }

    return <Slot />;
}
