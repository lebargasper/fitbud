import { router, useLocalSearchParams } from "expo-router";
import { useState, useRef } from "react";
import { Camera, CameraView } from "expo-camera";
import {
    Text,
    View,
    TouchableOpacity,
    StyleSheet,
    Alert,
    Modal,
} from "react-native";

export default function RegisterFace() {
    const { username } = useLocalSearchParams<{ username: string }>();
    const [loading, setLoading] = useState(false);
    const [showCameraModal, setShowCameraModal] = useState(false);
    const [hasPermission, setHasPermission] = useState<boolean | null>(null);
    const cameraRef = useRef<any>(null);

    const handleOpenCamera = async () => {
        const { status } = await Camera.requestCameraPermissionsAsync();
        setHasPermission(status === "granted");

        if (status === "granted") {
            setShowCameraModal(true);
        } else {
            Alert.alert(
                "Dovoljenje",
                "Za nadaljevanje je potrebno dovoljenje za kamero."
            );
        }
    };

    const takePictureAndRegister = async () => {
        if (!cameraRef.current || loading) return;

        setLoading(true);
        try {
            const photo = await cameraRef.current.takePictureAsync({
                quality: 0.5,
                base64: true,
                skipProcessing: false,
            });

            if (!photo.base64) {
                Alert.alert("Napaka", "Slike ni bilo mogoče zajeti.");
                return;
            }

            const response = await fetch(
                `http://${process.env.EXPO_PUBLIC_BACKEND_IP}:5000/register`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        username: username,
                        image: `data:image/jpeg;base64,${photo.base64}`,
                    }),
                }
            );

            const data = await response.json();

            if (response.ok && data.success) {
                setShowCameraModal(false);
                Alert.alert(
                    "Uspešno!",
                    "FaceID je bil uspešno nastavljen.",
                    [{ text: "OK", onPress: () => router.replace("/login") }]
                );
            } else {
                Alert.alert(
                    "Napaka",
                    data.error || "Registracija obraza ni uspela. Poskusi znova."
                );
            }
        } catch (error) {
            Alert.alert("Napaka", "Težava pri komunikaciji s strežnikom.");
            console.error("FaceID register error:", error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.form}>
                <Text style={styles.title}>Nastavi FaceID</Text>
                <Text style={styles.subtitle}>
                    Nastavi FaceID za hitrejšo in varnejšo prijavo.
                </Text>

                <TouchableOpacity
                    style={[styles.button, loading && styles.buttonDisabled]}
                    onPress={handleOpenCamera}
                    disabled={loading}
                >
                    <Text style={styles.buttonText}>
                        {loading ? "Registracija..." : "Registriraj obraz"}
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => router.replace("/login")}>
                    <Text style={styles.linkText}>Preskoči za zdaj</Text>
                </TouchableOpacity>
            </View>

            <Modal visible={showCameraModal} animationType="slide">
                <View style={{ flex: 1, backgroundColor: "#000", justifyContent: "center" }}>
                    {hasPermission ? (
                        <CameraView
                            style={{ flex: 1 }}
                            facing="front"
                            ref={cameraRef}
                        >
                            <View style={{
                                flex: 1,
                                justifyContent: "flex-end",
                                alignItems: "center",
                                marginBottom: 36,
                            }}>
                                <TouchableOpacity
                                    onPress={takePictureAndRegister}
                                    style={{
                                        width: 70,
                                        height: 70,
                                        borderRadius: 35,
                                        backgroundColor: "#fff",
                                        justifyContent: "center",
                                        alignItems: "center",
                                    }}
                                >
                                    <View style={{
                                        width: 60,
                                        height: 60,
                                        borderRadius: 30,
                                        borderWidth: 2,
                                        borderColor: "#000",
                                    }} />
                                </TouchableOpacity>

                                <TouchableOpacity
                                    onPress={() => setShowCameraModal(false)}
                                    style={{ marginTop: 20 }}
                                >
                                    <Text style={{ color: "#fff", fontSize: 16 }}>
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
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, justifyContent: "center", backgroundColor: "#fff" },
    form: { paddingHorizontal: 24, gap: 12 },
    title: { fontSize: 28, fontWeight: "700", color: "#111", marginBottom: 4 },
    subtitle: { fontSize: 15, color: "#666", marginBottom: 12 },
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
});