import { View, Text, StyleSheet } from "react-native";

export default function Test() {
    return (
        <View style={styles.container}>
            <Text style={styles.text}>Hello World, you are logged in!</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#fff",
    },
    text: {
        fontSize: 20,
        fontWeight: "600",
        color: "#111",
    },
});
