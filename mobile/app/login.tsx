import { router } from "expo-router";
import { useState } from "react";
import * as SecureStore from "expo-secure-store";
import {
    Text,
    View,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    Alert,
} from "react-native";

import { connectMQTT } from '../services/mqttService';

export const saveToken = async (token: string) => {
    await SecureStore.setItemAsync("userToken", token);
};

export const getToken = async () => {
    return await SecureStore.getItemAsync("userToken");
};

export const deleteToken = async () => {
    await SecureStore.deleteItemAsync("userToken");
};

export default function Login() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        if (!username || !password) {
            Alert.alert("Error", "username and password are required");
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(
                `http://${process.env.EXPO_PUBLIC_BACKEND_IP}:3000/user/login`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ username, password }),
                },
            );

            const data = await response.json();

            if (!response.ok) {
                Alert.alert(
                    "Login Failed",
                    data.message || "Invalid credentials",
                );
                return;
            }

            await saveToken(data.token);
            connectMQTT(data.user.id);

            router.replace("/test/hello");
        } catch (error) {
            Alert.alert("Error", "Network error, please try again");
            console.error("Network error:", error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
            <View style={styles.form}>
                <Text style={styles.title}>Welcome Back</Text>
                <Text style={styles.subtitle}>Sign in to your account</Text>

                <TextInput
                    style={styles.input}
                    placeholder="Username"
                    placeholderTextColor="#111"
                    value={username}
                    onChangeText={setUsername}
                    autoCapitalize="none"
                />
                <TextInput
                    style={styles.input}
                    placeholder="Password"
                    placeholderTextColor="#111"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                />

                <TouchableOpacity
                    style={[styles.button, loading && styles.buttonDisabled]}
                    onPress={handleLogin}
                    disabled={loading}
                >
                    <Text style={styles.buttonText}>
                        {loading ? "Logging in..." : "Log In"}
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => router.push("/register")}>
                    <Text style={styles.linkText}>
                        Don't have an account?{" "}
                        <Text style={styles.linkTextBold}>Sign up</Text>
                    </Text>
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: "center",
        backgroundColor: "#fff",
    },
    form: {
        paddingHorizontal: 24,
        gap: 12,
    },
    title: {
        fontSize: 28,
        fontWeight: "700",
        color: "#111",
        marginBottom: 4,
    },
    subtitle: {
        fontSize: 15,
        color: "#666",
        marginBottom: 12,
    },
    input: {
        borderWidth: 1,
        borderColor: "#ddd",
        borderRadius: 10,
        padding: 14,
        fontSize: 15,
        backgroundColor: "#fafafa",
    },
    forgotText: {
        color: "#111",
        fontSize: 14,
        fontWeight: "600",
        textAlign: "right",
        marginTop: -4,
    },
    button: {
        backgroundColor: "#111",
        borderRadius: 10,
        padding: 16,
        alignItems: "center",
        marginTop: 4,
    },
    buttonDisabled: {
        backgroundColor: "#999",
    },
    buttonText: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "600",
    },
    linkText: {
        textAlign: "center",
        color: "#666",
        fontSize: 14,
        marginTop: 8,
    },
    linkTextBold: {
        color: "#111",
        fontWeight: "600",
    },
});
