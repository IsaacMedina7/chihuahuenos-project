"use client";

import { TOKEN_NAME } from "../constants";
import { JwtUserPayload } from "../entities";

export function getClientToken(): string | null {
    if (typeof document === "undefined") return null;
    const match = document.cookie
        .split("; ")
        .find((row) => row.startsWith(`${TOKEN_NAME}=`));
    return match ? decodeURIComponent(match.split("=")[1]) : null;
}

export function getClientUser(): JwtUserPayload | null {
    const token = getClientToken();
    if (!token) return null;
    try {
        const base64Url = token.split(".")[1];
        const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        const jsonPayload = new TextDecoder().decode(bytes);
        return JSON.parse(jsonPayload);
    } catch {
        return null;
    }
}

export function clearClientSession() {
    document.cookie = `${TOKEN_NAME}=; path=/; max-age=0`;
}