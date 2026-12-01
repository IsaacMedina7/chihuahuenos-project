import { NextRequest, NextResponse } from "next/server";
import { TOKEN_NAME } from "./constants";
import { JwtUserPayload } from "./entities";

function decodeJwtPayload(token: string): JwtUserPayload | null {
    try {
        const base64Url = token.split(".")[1];
        if (!base64Url) return null;
        const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        const jsonPayload = new TextDecoder().decode(bytes);
        return JSON.parse(jsonPayload);
    } catch {
        return null;
    }
}

export function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const token = request.cookies.get(TOKEN_NAME)?.value;
    const user = token ? decodeJwtPayload(token) : null;

    const isExpired = user?.exp ? user.exp * 1000 < Date.now() : false;
    const isAuthenticated = Boolean(user && !isExpired);
    const isAdmin = Boolean(user?.userRoles?.includes("Admin"));

    // Si ya inició sesión y entra a login o signup, redirigir según su rol
    if (isAuthenticated && (pathname === "/login" || pathname === "/signup")) {
        return NextResponse.redirect(new URL(isAdmin ? "/admin" : "/", request.url));
    }

    // Rutas exclusivas de Administrador
    if (pathname.startsWith("/admin")) {
        if (!isAuthenticated) {
            return NextResponse.redirect(new URL("/login", request.url));
        }
        if (!isAdmin) {
            return NextResponse.redirect(new URL("/", request.url));
        }
    }

    // Rutas que requieren sesión iniciada (Historial de boletos y verificación INE)
    if (pathname.startsWith("/my-tickets")) {
        if (!isAuthenticated) {
            return NextResponse.redirect(new URL("/login", request.url));
        }
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/login", "/signup", "/admin/:path*", "/my-tickets/:path*"],
};