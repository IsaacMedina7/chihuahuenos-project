import { cookies } from "next/headers";
import { TOKEN_NAME } from "../constants";
import { JwtUserPayload } from "../entities";

export function getServerToken(): string | undefined {
    return cookies().get(TOKEN_NAME)?.value;
}

export function getServerAuthHeaders(): Record<string, string> {
    const token = getServerToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
}

export function getServerUser(): JwtUserPayload | null {
    const token = getServerToken();
    if (!token) return null;
    try {
        const base64Url = token.split(".")[1];
        const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
        const jsonPayload = Buffer.from(base64, "base64").toString("utf-8");
        return JSON.parse(jsonPayload);
    } catch {
        return null;
    }
}