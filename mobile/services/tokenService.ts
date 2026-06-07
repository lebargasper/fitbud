import * as SecureStore from "expo-secure-store";

export const saveToken = async (token: string) => {
    await SecureStore.setItemAsync("userToken", token);
};

export const getToken = async () => {
    return await SecureStore.getItemAsync("userToken");
};

export const deleteToken = async () => {
    await SecureStore.deleteItemAsync("userToken");
};

function decodeJWT(token: string): Record<string, any> | null {
    try {
        const payload = token.split(".")[1];
        const decoded = atob(payload);
        return JSON.parse(decoded);
    } catch {
        return null;
    }
}

export async function getUserId(): Promise<string | null> {
    const token = await getToken();
    if (!token) return null;
    const payload = decodeJWT(token);
    return payload?.userId ?? null;
}

export async function getUsername(): Promise<string | null> {
    const token = await getToken();
    if (!token) return null;
    const payload = decodeJWT(token);
    return payload?.username ?? null;
}
