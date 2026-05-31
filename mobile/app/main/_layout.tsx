import { useEffect, useState, createContext, useContext } from "react";
import { View, ActivityIndicator } from "react-native";
import { Slot, router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import {
    deleteToken,
    getUserId,
    getUsername,
} from "../../services/tokenService";

interface AuthContextType {
    logout: () => Promise<void>;
    userId: string | null;
    username: string | null;
}

export const AuthContext = createContext<AuthContextType>({
    logout: async () => {},
    userId: null,
    username: null,
});

export const useAuth = () => useContext(AuthContext);

export default function UsersLayout() {
    const [checking, setChecking] = useState(true);
    const [userId, setUserId] = useState<string | null>(null);
    const [username, setUsername] = useState<string | null>(null);

    useEffect(() => {
        const checkAuth = async () => {
            try {
                const token = await SecureStore.getItemAsync("userToken");
                if (!token) {
                    router.replace("/login");
                    return;
                }
                const id = await getUserId();
                const name = await getUsername();
                setUserId(id);
                setUsername(name);
                setChecking(false);
            } catch (error) {
                router.replace("/login");
            }
        };
        checkAuth();
    }, []);

    const logout = async () => {
        await deleteToken();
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
        <AuthContext.Provider value={{ logout, userId, username }}>
            <Slot />
        </AuthContext.Provider>
    );
}
