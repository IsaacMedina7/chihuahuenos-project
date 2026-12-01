"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Chip } from "@nextui-org/react";
import { LuBus, LuSearch, LuShieldCheck, LuTicket, LuUser } from "react-icons/lu";
import { API_URL } from "@/constants";
import { JwtUserPayload, VerificationStatus } from "@/entities";
import { clearClientSession, getClientToken, getClientUser } from "@/helpers/clientAuth";

const VERIFICATION_BADGE: Record<VerificationStatus, { label: string; style: string }> = {
    UNVERIFIED: {
        label: "Sin Verificar",
        style: "bg-slate-700/90 text-slate-200 border border-slate-600",
    },
    PENDING: {
        label: "Pendiente de Verificación",
        style: "bg-amber-400/20 text-amber-300 border border-amber-400/40",
    },
    VERIFIED: {
        label: "Viajero Verificado",
        style: "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40",
    },
    REJECTED: {
        label: "INE Rechazada",
        style: "bg-amber-500/25 text-amber-200 border border-amber-400/50",
    },
};

export default function Navbar({ initialUser }: { initialUser: JwtUserPayload | null }) {
    const [user, setUser] = useState<JwtUserPayload | null>(initialUser);
    const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>(
        initialUser?.verificationStatus || "UNVERIFIED",
    );
    const [logoError, setLogoError] = useState(false);
    const pathname = usePathname();
    const router = useRouter();

    useEffect(() => {
        const currentUser = getClientUser();
        setUser(currentUser);

        if (currentUser && !currentUser.userRoles?.includes("Admin")) {
            setVerificationStatus(currentUser.verificationStatus || "UNVERIFIED");
            const token = getClientToken();
            if (token) {
                fetch(`${API_URL}/auth/users/${currentUser.userId}`, {
                    headers: { Authorization: `Bearer ${token}` },
                    cache: "no-store",
                })
                    .then((res) => (res.ok ? res.json() : null))
                    .then((data) => {
                        if (data?.verificationStatus) {
                            setVerificationStatus(data.verificationStatus);
                        }
                    })
                    .catch(() => { });
            }
        }
    }, [pathname]);

    const isAdmin = user?.userRoles?.includes("Admin");
    const badge = VERIFICATION_BADGE[verificationStatus] || VERIFICATION_BADGE.UNVERIFIED;

    const handleLogout = () => {
        clearClientSession();
        setUser(null);
        router.push("/login");
        router.refresh();
    };

    return (
        <header className="w-full sticky top-0 z-50 shadow-sm">
            {/* Franja superior de atención al viajero */}
            <div className="bg-[#091B30] text-slate-300 text-xs border-b border-slate-800">
                <div className="max-w-6xl mx-auto px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
                    <span>
                        Atención a Pasajeros 24/7: <strong>800 710 4200</strong>
                    </span>
                    <div className="flex items-center gap-4">
                        <span className="hidden sm:inline">Equipaje documentado hasta 25 kg sin costo</span>
                        <span className="text-amber-400 font-medium">Compra segura en línea</span>
                    </div>
                </div>
            </div>

            {/* Barra principal de navegación */}
            <div className="bg-[#0F2942] text-white">
                <div className="max-w-6xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-4">
                    <Link href="/" className="flex items-center gap-4 group">
                        {!logoError ? (
                            <img
                                src="/logo.png"
                                alt="Chihuahueños Transportes S.A. de C.V."
                                className="h-20 sm:h-24 w-auto object-contain shrink-0 transition-transform group-hover:scale-105"
                                onError={() => setLogoError(true)}
                            />
                        ) : (
                            <div className="w-14 h-14 rounded-xl bg-white/10 flex items-center justify-center text-amber-400">
                                <LuBus size={32} />
                            </div>
                        )}

                        <div className="hidden sm:block border-l border-slate-600/80 pl-4">
                            <p className="text-xs md:text-sm text-amber-400 font-semibold leading-snug max-w-[190px]">
                                Conectando caminos, acercando destinos
                            </p>
                        </div>
                    </Link>

                    <nav className="flex items-center gap-2 sm:gap-3 flex-wrap">
                        <Link
                            href="/"
                            className={`flex items-center gap-1.5 text-sm font-medium px-3.5 py-2 rounded-lg transition ${pathname === "/"
                                    ? "bg-white text-[#0F2942] font-semibold shadow-sm"
                                    : "text-slate-200 hover:bg-white/10"
                                }`}
                        >
                            <LuSearch size={16} />
                            <span>Buscar Viajes</span>
                        </Link>

                        {user && !isAdmin && (
                            <Link
                                href="/my-tickets"
                                className={`flex items-center gap-1.5 text-sm font-medium px-3.5 py-2 rounded-lg transition ${pathname.startsWith("/my-tickets")
                                        ? "bg-white text-[#0F2942] font-semibold shadow-sm"
                                        : "text-slate-200 hover:bg-white/10"
                                    }`}
                            >
                                <LuTicket size={16} />
                                <span>Mis Boletos e INE</span>
                            </Link>
                        )}

                        {isAdmin && (
                            <Link
                                href="/admin"
                                className={`flex items-center gap-1.5 text-sm font-medium px-3.5 py-2 rounded-lg transition ${pathname.startsWith("/admin")
                                        ? "bg-white text-[#0F2942] font-semibold shadow-sm"
                                        : "text-slate-200 hover:bg-white/10"
                                    }`}
                            >
                                <LuShieldCheck size={16} />
                                <span>Administración</span>
                            </Link>
                        )}

                        {user ? (
                            <div className="flex items-center gap-3 pl-3 ml-1 border-l border-slate-700">
                                <div className="text-right hidden md:block">
                                    <p className="text-xs font-semibold text-white leading-tight flex items-center justify-end gap-1">
                                        <LuUser size={14} className="text-amber-400" />
                                        {user.userFullName}
                                    </p>
                                    {isAdmin ? (
                                        <Chip
                                            size="sm"
                                            color="warning"
                                            variant="flat"
                                            className="h-4 text-[10px] mt-0.5 text-amber-300"
                                        >
                                            Operador Admin
                                        </Chip>
                                    ) : (
                                        <Chip
                                            size="sm"
                                            variant="flat"
                                            className={`h-4 text-[10px] mt-0.5 font-medium ${badge.style}`}
                                        >
                                            {badge.label}
                                        </Chip>
                                    )}
                                </div>
                                <Button
                                    size="sm"
                                    variant="bordered"
                                    className="border-slate-500 text-slate-200 hover:border-white hover:text-white font-medium"
                                    onPress={handleLogout}
                                >
                                    Cerrar sesión
                                </Button>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2 pl-2 border-l border-slate-700">
                                <Button
                                    as={Link}
                                    href="/login"
                                    size="sm"
                                    variant="bordered"
                                    className="text-white border-slate-400 hover:border-white font-medium"
                                >
                                    Iniciar Sesión
                                </Button>
                                <Button
                                    as={Link}
                                    href="/signup"
                                    size="sm"
                                    className="bg-amber-400 hover:bg-amber-300 font-bold text-[#091B30]"
                                >
                                    Registrarse
                                </Button>
                            </div>
                        )}
                    </nav>
                </div>
            </div>
        </header>
    );
}