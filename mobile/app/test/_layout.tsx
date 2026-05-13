import { useEffect, useState, createContext, useContext } from "react";
import { View, ActivityIndicator } from "react-native";
import { Slot, router } from "expo-router";
import * as SecureStore from "expo-secure-store";

export const AuthContext = createContext({ logout: async () => {} });

export const useAuth = () => useContext(AuthContext);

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

    const logout = async () => {
        await SecureStore.deleteItemAsync("userToken");
        router.replace("/login");
    };

    if (checking) {
        return (
            <View
                style={{
                    flex: 1,
                    justifyContent: "center",
                    alignItems: "center",
                }}
            >
                <ActivityIndicator size="large" color="#111" />
            </View>
        );
    }

    return (
        <AuthContext.Provider value={{ logout }}>
            <Slot />
        </AuthContext.Provider>
    );
}
