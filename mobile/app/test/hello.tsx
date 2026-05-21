import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useAuth } from "./_layout";
import { disconnectMQTT } from '../../services/mqttService';


export default function Hello() {
    const { logout } = useAuth();

    const handleLogout = async () => {
        disconnectMQTT();
        
        await logout();
    };

    return (
        <View style={styles.container}>
            <Text style={styles.text}>Hello World, you are logged in!</Text>
            <TouchableOpacity style={styles.button} onPress={handleLogout}>
                <Text style={styles.buttonText}>Log Out</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#fff",
        gap: 20,
    },
    text: {
        fontSize: 20,
        fontWeight: "600",
        color: "#111",
    },
    button: {
        backgroundColor: "#111",
        paddingVertical: 12,
        paddingHorizontal: 32,
        borderRadius: 10,
    },
    buttonText: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "600",
    },
});
