import { router } from "expo-router";
import { useState, useRef } from "react";
import { Camera, CameraView } from "expo-camera";
import {
    Text,
    View,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    Alert,
    Modal,
} from "react-native";
import { getUserId, saveToken } from "../services/tokenService";
import { connectMQTT, publishLocation } from "@/services/mqttService";
import { startLocationTracking } from "@/services/locationService";

export default function Login() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [showCameraModal, setShowCameraModal] = useState(false);
    const [hasPermission, setHasPermission] = useState<boolean | null>(null);
    const cameraRef = useRef<any>(null);

    const handleInitialLogin = async () => {
        if (!username || !password) {
            Alert.alert("Error", "Username and password are required");
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(
                `http://${process.env.EXPO_PUBLIC_BACKEND_IP}:3000/user/login`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        username,
                        password,
                        checkPasswordOnly: true,
                    }),
                },
            );

            const data = await response.json();

            if (!response.ok) {
                Alert.alert(
                    "Login Failed",
                    data.message || "Invalid credentials",
                );
                setLoading(false);
                return;
            }

            const { status } = await Camera.requestCameraPermissionsAsync();
            setHasPermission(status === "granted");

            if (status === "granted") {
                setShowCameraModal(true);
            } else {
                Alert.alert(
                    "Dovoljenje",
                    "Za nadaljevanje je potrebno dovoljenje za kamero.",
                );
                setLoading(false);
            }
        } catch (error) {
            Alert.alert("Error", "Network error, please try again");
            setLoading(false);
        }
    };

    const takePictureAndVerify = async () => {
        if (!cameraRef.current) return;

        try {
            const options = {
                quality: 0.5,
                base64: true,
                skipProcessing: false,
            };
            const photo = await cameraRef.current.takePictureAsync(options);

            if (!photo.base64) {
                Alert.alert("Napaka", "Slike ni bilo mogoče zajeti.");
                return;
            }

            const response = await fetch(
                `http://${process.env.EXPO_PUBLIC_BACKEND_IP}:3000/user/login`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        username,
                        password,
                        image: `data:image/jpeg;base64,${photo.base64}`,
                    }),
                },
            );

            const data = await response.json();

            if (!response.ok) {
                Alert.alert(
                    "FaceID ni uspel",
                    data.error || "Prepoznava obraza ni uspešna.",
                );
                return;
            }

            setShowCameraModal(false);
            await saveToken(data.token);

            const id = await getUserId();
            connectMQTT(id!, () => {
                startLocationTracking(id!, publishLocation);
            });

            router.replace("/main/hello");
        } catch (error) {
            Alert.alert("Error", "Težava pri komunikaciji s strežnikom.");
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
                <Text style={styles.subtitle}>
                    Sign in with Password & FaceID
                </Text>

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
                    onPress={handleInitialLogin}
                    disabled={loading}
                >
                    <Text style={styles.buttonText}>
                        {loading ? "Processing..." : "Log In"}
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => router.push("/register")}>
                    <Text style={styles.linkText}>
                        Don't have an account?{" "}
                        <Text style={styles.linkTextBold}>Sign up</Text>
                    </Text>
                </TouchableOpacity>
            </View>

            <Modal visible={showCameraModal} animationType="slide">
                <View
                    style={{
                        flex: 1,
                        backgroundColor: "#000",
                        justifyContent: "center",
                    }}
                >
                    {hasPermission ? (
                        <CameraView
                            style={{ flex: 1 }}
                            facing="front"
                            ref={cameraRef}
                        >
                            <View
                                style={{
                                    flex: 1,
                                    justifyContent: "flex-end",
                                    alignItems: "center",
                                    marginBottom: 36,
                                }}
                            >
                                <TouchableOpacity
                                    onPress={takePictureAndVerify}
                                    style={{
                                        width: 70,
                                        height: 70,
                                        borderRadius: 35,
                                        backgroundColor: "#fff",
                                        justifyContent: "center",
                                        alignItems: "center",
                                    }}
                                >
                                    <View
                                        style={{
                                            width: 60,
                                            height: 60,
                                            borderRadius: 30,
                                            borderWidth: 2,
                                            borderColor: "#000",
                                        }}
                                    />
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={() => {
                                        setShowCameraModal(false);
                                        setLoading(false);
                                    }}
                                    style={{ marginTop: 20 }}
                                >
                                    <Text
                                        style={{ color: "#fff", fontSize: 16 }}
                                    >
                                        Prekliči
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </CameraView>
                    ) : (
                        <Text style={{ color: "#fff", textAlign: "center" }}>
                            Ni dostopa do kamere
                        </Text>
                    )}
                </View>
            </Modal>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, justifyContent: "center", backgroundColor: "#fff" },
    form: { paddingHorizontal: 24, gap: 12 },
    title: { fontSize: 28, fontWeight: "700", color: "#111", marginBottom: 4 },
    subtitle: { fontSize: 15, color: "#666", marginBottom: 12 },
    input: {
        borderWidth: 1,
        borderColor: "#ddd",
        borderRadius: 10,
        padding: 14,
        fontSize: 15,
        backgroundColor: "#fafafa",
    },
    button: {
        backgroundColor: "#111",
        borderRadius: 10,
        padding: 16,
        alignItems: "center",
        marginTop: 4,
    },
    buttonDisabled: { backgroundColor: "#999" },
    buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
    linkText: {
        textAlign: "center",
        color: "#666",
        fontSize: 14,
        marginTop: 8,
    },
    linkTextBold: { color: "#111", fontWeight: "600" },
});
