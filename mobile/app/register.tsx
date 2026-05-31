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
    ScrollView,
} from "react-native";
import { getUserId, saveToken } from "@/services/tokenService";
import { connectMQTT, publishLocation } from "@/services/mqttService";
import { startLocationTracking } from "@/services/locationService";

export default function Register() {
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [height, setHeight] = useState("");
    const [weight, setWeight] = useState("");
    const [age, setAge] = useState("");
    const [gender, setGender] = useState("");
    const [dailyStepGoal, setDailyStepGoal] = useState("");
    const [loading, setLoading] = useState(false);

    const handleRegister = async () => {
        if (
            !username ||
            !email ||
            !password ||
            !confirmPassword ||
            !height ||
            !weight ||
            !age ||
            !gender ||
            !dailyStepGoal
        ) {
            Alert.alert("Error", "All fields are required");
            return;
        }

        if (password !== confirmPassword) {
            Alert.alert("Error", "Passwords do not match");
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(
                `http://${process.env.EXPO_PUBLIC_BACKEND_IP}:3000/user/register`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        username,
                        email,
                        password,
                        height: Number(height),
                        weight: Number(weight),
                        age: Number(age),
                        gender,
                        dailyStepGoal: Number(dailyStepGoal),
                    }),
                },
            );

            const data = await response.json();

            if (!response.ok) {
                Alert.alert(
                    "Registration Failed",
                    data.message || "Something went wrong",
                );
                return;
            }

            await saveToken(data.token);

            const id = await getUserId();
            connectMQTT(id!, () => {
                startLocationTracking(id!, publishLocation);
            });
            router.replace("/main/hello");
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
            <ScrollView
                contentContainerStyle={styles.scrollContainer}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.form}>
                    <Text style={styles.title}>Create Account</Text>
                    <Text style={styles.subtitle}>Sign up to get started</Text>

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
                        placeholder="Email"
                        placeholderTextColor="#111"
                        value={email}
                        onChangeText={setEmail}
                        keyboardType="email-address"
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
                    <TextInput
                        style={styles.input}
                        placeholder="Confirm Password"
                        placeholderTextColor="#111"
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        secureTextEntry
                    />
                    <TextInput
                        style={styles.input}
                        placeholder="Height (cm)"
                        placeholderTextColor="#111"
                        value={height}
                        onChangeText={setHeight}
                        keyboardType="numeric"
                    />
                    <TextInput
                        style={styles.input}
                        placeholder="Weight (kg)"
                        placeholderTextColor="#111"
                        value={weight}
                        onChangeText={setWeight}
                        keyboardType="numeric"
                    />
                    <TextInput
                        style={styles.input}
                        placeholder="Age"
                        placeholderTextColor="#111"
                        value={age}
                        onChangeText={setAge}
                        keyboardType="numeric"
                    />
                    <TextInput
                        style={styles.input}
                        placeholder="Gender (Male/Female/Other)"
                        placeholderTextColor="#111"
                        value={gender}
                        onChangeText={setGender}
                    />
                    <TextInput
                        style={styles.input}
                        placeholder="Daily Step Goal"
                        placeholderTextColor="#111"
                        value={dailyStepGoal}
                        onChangeText={setDailyStepGoal}
                        keyboardType="numeric"
                    />

                    <TouchableOpacity
                        style={[
                            styles.button,
                            loading && styles.buttonDisabled,
                        ]}
                        onPress={handleRegister}
                        disabled={loading}
                    >
                        <Text style={styles.buttonText}>
                            {loading ? "Creating account..." : "Register"}
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => router.push("/login")}>
                        <Text style={styles.linkText}>
                            Already have an account?{" "}
                            <Text style={styles.linkTextBold}>Log in</Text>
                        </Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#fff",
    },
    scrollContainer: {
        paddingVertical: 40,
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
        color: "#111",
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
