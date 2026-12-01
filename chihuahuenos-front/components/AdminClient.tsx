"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
    Button,
    Card,
    CardBody,
    CardHeader,
    Chip,
    Input,
    Tab,
    Tabs,
} from "@nextui-org/react";
import {
    LuArrowRight,
    LuBus,
    LuCalendar,
    LuCircleCheck,
    LuClock,
    LuDollarSign,
    LuExternalLink,
    LuMapPin,
    LuPlus,
    LuShieldCheck,
    LuTrash2,
    LuUsers,
    LuX,
} from "react-icons/lu";
import { API_URL } from "@/constants";
import { JwtUserPayload, Route, Trip, User, VerificationStatus } from "@/entities";
import { getClientToken } from "@/helpers/clientAuth";

interface Props {
    adminUser: JwtUserPayload;
    initialRoutes: Route[];
    initialTrips: Trip[];
    initialUsers: User[];
}

const MEXICAN_STATES = [
    "Aguascalientes",
    "Baja California Norte",
    "Baja California Sur",
    "Campeche",
    "Chiapas",
    "Chihuahua",
    "Ciudad de México",
    "Coahuila",
    "Colima",
    "Durango",
    "Estado de México",
    "Guanajuato",
    "Guerrero",
    "Hidalgo",
    "Jalisco",
    "Michoacán",
    "Morelos",
    "Nayarit",
    "Nuevo León",
    "Oaxaca",
    "Puebla",
    "Querétaro",
    "Quintana Roo",
    "San Luis Potosí",
    "Sinaloa",
    "Sonora",
    "Tabasco",
    "Tamaulipas",
    "Tlaxcala",
    "Veracruz",
    "Yucatán",
    "Zacatecas",
];

const VERIFICATION_UI: Record<
    VerificationStatus,
    { label: string; color: "default" | "warning" | "success" | "danger" }
> = {
    UNVERIFIED: { label: "Sin verificar", color: "default" },
    PENDING: { label: "Pendiente de revisión", color: "warning" },
    VERIFIED: { label: "Verificado", color: "success" },
    REJECTED: { label: "Rechazado", color: "danger" },
};

export default function AdminClient({
    adminUser,
    initialRoutes,
    initialTrips,
    initialUsers,
}: Props) {
    const router = useRouter();
    const [routes, setRoutes] = useState<Route[]>(initialRoutes);
    const [trips, setTrips] = useState<Trip[]>(initialTrips);
    const [users, setUsers] = useState<User[]>(initialUsers);

    const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);

    const [originState, setOriginState] = useState("");
    const [destinationState, setDestinationState] = useState("");
    const [estimatedHours, setEstimatedHours] = useState("6");
    const [basePrice, setBasePrice] = useState("850");
    const [creatingRoute, setCreatingRoute] = useState(false);

    const [selectedRouteId, setSelectedRouteId] = useState("");
    const [busNumber, setBusNumber] = useState("");
    const [departureDate, setDepartureDate] = useState("");
    const [departureTime, setDepartureTime] = useState("08:00");
    const [price, setPrice] = useState("950");
    const [creatingTrip, setCreatingTrip] = useState(false);

    const activeRoutes = useMemo(() => routes.filter((r) => r.isActive), [routes]);

    const stats = useMemo(() => {
        let soldSeats = 0;
        let totalCapacity = 0;
        let totalRevenue = 0;

        trips.forEach((t) => {
            totalCapacity += t.totalSeats || 32;
            const soldInTrip = (t.tickets || []).filter((tk) => tk.status === "SOLD").length;
            soldSeats += soldInTrip;
            totalRevenue += soldInTrip * (t.price || 0);
        });

        const pendingUsers = users.filter(
            (u) => !u.userRoles?.includes("Admin") && u.verificationStatus === "PENDING",
        ).length;

        return {
            soldSeats,
            totalCapacity,
            totalRevenue,
            pendingUsers,
        };
    }, [trips, users]);

    const managedUsers = useMemo(() => {
        const priority: Record<VerificationStatus, number> = {
            PENDING: 0,
            REJECTED: 1,
            UNVERIFIED: 2,
            VERIFIED: 3,
        };
        return [...users]
            .filter((u) => u.userId !== adminUser.userId)
            .sort((a, b) => {
                const aIsAdmin = a.userRoles?.includes("Admin") ? 1 : 0;
                const bIsAdmin = b.userRoles?.includes("Admin") ? 1 : 0;
                if (aIsAdmin !== bIsAdmin) return aIsAdmin - bIsAdmin;
                return (priority[a.verificationStatus] ?? 9) - (priority[b.verificationStatus] ?? 9);
            });
    }, [users, adminUser.userId]);

    const refreshAll = async () => {
        const token = getClientToken();
        const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
        try {
            const [rRes, tRes, uRes] = await Promise.all([
                fetch(`${API_URL}/routes`, { cache: "no-store" }),
                fetch(`${API_URL}/trips`, { cache: "no-store" }),
                fetch(`${API_URL}/auth/users`, { headers, cache: "no-store" }),
            ]);
            if (rRes.ok) setRoutes(await rRes.json());
            if (tRes.ok) setTrips(await tRes.json());
            if (uRes.ok) setUsers(await uRes.json());
        } catch {
            // Silencioso en recarga
        }
    };

    const handleVerificationDecision = async (userId: string, status: "VERIFIED" | "REJECTED") => {
        const token = getClientToken();
        if (!token) return;

        setBusyId(userId);
        setFeedback(null);

        try {
            let res = await fetch(`${API_URL}/auth/users/${userId}/verification`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ verificationStatus: status }),
            });

            if (res.status === 404) {
                res = await fetch(`${API_URL}/auth/users/${userId}`, {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ verificationStatus: status }),
                });
            }

            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                setFeedback({
                    type: "error",
                    text: err?.message || "No se pudo actualizar el estatus de verificación.",
                });
                setBusyId(null);
                return;
            }

            setUsers((prev) =>
                prev.map((u) => (u.userId === userId ? { ...u, verificationStatus: status } : u)),
            );
            setFeedback({
                type: "success",
                text:
                    status === "VERIFIED"
                        ? "Identificación aprobada. El pasajero ahora aparece como Verificado."
                        : "Documento rechazado. Se solicitará al pasajero subir una nueva imagen.",
            });
        } catch {
            setFeedback({ type: "error", text: "Error de red al validar la identificación." });
        } finally {
            setBusyId(null);
        }
    };

    const handleToggleAdminRole = async (targetUser: User) => {
        const token = getClientToken();
        if (!token) return;

        const currentlyAdmin = Boolean(targetUser.userRoles?.includes("Admin"));
        const nextRoles = currentlyAdmin ? ["Client"] : ["Admin"];

        setBusyId(targetUser.userId);
        setFeedback(null);

        try {
            const res = await fetch(`${API_URL}/auth/users/${targetUser.userId}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ userRoles: nextRoles }),
            });

            if (!res.ok) {
                setFeedback({
                    type: "error",
                    text: "No se pudo actualizar el rol de este usuario.",
                });
                setBusyId(null);
                return;
            }

            await refreshAll();
            setFeedback({
                type: "success",
                text: currentlyAdmin
                    ? `${targetUser.userFullName} volvió al rol de Pasajero.`
                    : `${targetUser.userFullName} ahora tiene permisos de Operador Administrador.`,
            });
        } catch {
            setFeedback({
                type: "error",
                text: "Error de conexión al actualizar el rol del usuario.",
            });
        } finally {
            setBusyId(null);
        }
    };

    // Crear nueva Ruta
    const handleCreateRoute = async (e: React.FormEvent) => {
        e.preventDefault();
        setFeedback(null);

        if (!originState || !destinationState) {
            setFeedback({ type: "error", text: "Selecciona tanto el estado de origen como el de destino." });
            return;
        }
        if (originState === destinationState) {
            setFeedback({ type: "error", text: "El origen y el destino no pueden ser el mismo estado." });
            return;
        }
        if (!basePrice || Number(basePrice) <= 0) {
            setFeedback({ type: "error", text: "Ingresa una tarifa base válida mayor a $0 MXN." });
            return;
        }

        const token = getClientToken();
        if (!token) return;

        setCreatingRoute(true);
        try {
            const res = await fetch(`${API_URL}/routes`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    originState,
                    destinationState,
                    estimatedHours: Number(estimatedHours) || 6,
                    basePrice: Number(basePrice),
                    isActive: true,
                }),
            });

            const data = await res.json();
            if (!res.ok) {
                const rawMsg = Array.isArray(data?.message) ? data.message.join(" ") : String(data?.message || "");
                let friendlyError = "No se pudo registrar la ruta. Verifica que todos los campos sean válidos.";

                if (rawMsg.toLowerCase().includes("already exists") || rawMsg.toLowerCase().includes("duplicate")) {
                    friendlyError = "Esa ruta entre origen y destino ya se encuentra registrada.";
                } else if (rawMsg.toLowerCase().includes("baseprice")) {
                    friendlyError = "La tarifa base debe ser un número positivo mayor a 0.";
                }

                setFeedback({ type: "error", text: friendlyError });
                setCreatingRoute(false);
                return;
            }

            setOriginState("");
            setDestinationState("");
            setEstimatedHours("6");
            setBasePrice("850");
            await refreshAll();
            setFeedback({ type: "success", text: "Nueva ruta agregada correctamente al catálogo operativo." });
        } catch {
            setFeedback({ type: "error", text: "No se pudo conectar con el servidor. Intenta de nuevo en unos segundos." });
        } finally {
            setCreatingRoute(false);
        }
    };

    const handleToggleRoute = async (route: Route) => {
        const token = getClientToken();
        if (!token) return;

        setBusyId(route.routeId);
        setFeedback(null);
        try {
            const res = await fetch(`${API_URL}/routes/${route.routeId}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ isActive: !route.isActive }),
            });

            if (res.ok) {
                await refreshAll();
                setFeedback({
                    type: "success",
                    text: `Ruta ${route.originState} → ${route.destinationState} ${!route.isActive ? "activada" : "pausada"
                        }.`,
                });
            }
        } finally {
            setBusyId(null);
        }
    };

    const handleDeleteRoute = async (routeId: string) => {
        const token = getClientToken();
        if (!token) return;

        setBusyId(routeId);
        setFeedback(null);
        try {
            const res = await fetch(`${API_URL}/routes/${routeId}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });

            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                setFeedback({
                    type: "error",
                    text:
                        err?.message ||
                        "No se puede eliminar una ruta que ya tiene viajes programados. Puedes pausarla.",
                });
                setBusyId(null);
                return;
            }

            await refreshAll();
            setFeedback({ type: "success", text: "Ruta eliminada correctamente." });
        } finally {
            setBusyId(null);
        }
    };

    const handleCreateTrip = async (e: React.FormEvent) => {
        e.preventDefault();
        setFeedback(null);

        if (!selectedRouteId || !busNumber.trim() || !departureDate || !departureTime) {
            setFeedback({
                type: "error",
                text: "Completa ruta, número de unidad, fecha y hora de salida.",
            });
            return;
        }

        const token = getClientToken();
        if (!token) return;

        setCreatingTrip(true);
        try {
            const res = await fetch(`${API_URL}/trips`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    routeId: selectedRouteId,
                    busNumber: busNumber.trim().toUpperCase(),
                    departureDate,
                    departureTime,
                    price: Number(price) || 850,
                    totalSeats: 32,
                }),
            });

            const data = await res.json();
            if (!res.ok) {
                setFeedback({ type: "error", text: data?.message || "No se pudo programar el viaje." });
                setCreatingTrip(false);
                return;
            }

            setBusNumber("");
            setDepartureDate("");
            await refreshAll();
            router.refresh();
            setFeedback({
                type: "success",
                text: "Viaje programado correctamente con sus 32 asientos listos para venta.",
            });
        } catch {
            setFeedback({ type: "error", text: "Error de conexión al programar el viaje." });
        } finally {
            setCreatingTrip(false);
        }
    };

    // Eliminar Viaje
    const handleDeleteTrip = async (tripId: string) => {
        const token = getClientToken();
        if (!token) return;

        setBusyId(tripId);
        setFeedback(null);
        try {
            const res = await fetch(`${API_URL}/trips/${tripId}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });

            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                setFeedback({
                    type: "error",
                    text: err?.message || "No se pudo eliminar el viaje (verifica si tiene boletos vendidos).",
                });
                setBusyId(null);
                return;
            }

            await refreshAll();
            router.refresh();
            setFeedback({ type: "success", text: "Viaje eliminado del itinerario." });
        } finally {
            setBusyId(null);
        }
    };

    return (
        <div className="space-y-8">
            <div className="bg-gradient-to-r from-[#091B30] via-[#0F2942] to-[#163A5F] text-white p-6 md:p-8 rounded-2xl shadow-lg flex flex-wrap items-center justify-between gap-4">
                <div>
                    <span className="text-xs uppercase tracking-widest text-amber-400 font-bold">
                        Centro de Control Operativo
                    </span>
                    <h1 className="text-2xl md:text-3xl font-extrabold mt-1">Panel de Administración</h1>
                    <p className="text-sm text-slate-300 mt-1">
                        Operador activo: <strong>{adminUser.userFullName}</strong> ({adminUser.userEmail})
                    </p>
                </div>

                <Button
                    onPress={refreshAll}
                    className="bg-amber-400 hover:bg-amber-300 text-[#091B30] font-bold"
                >
                    Sincronizar datos
                </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="border border-slate-200 shadow-sm bg-white">
                    <CardBody className="p-5 flex flex-row items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                            <LuDollarSign size={24} />
                        </div>
                        <div>
                            <p className="text-xs font-semibold uppercase text-slate-400">Ingresos Confirmados</p>
                            <p className="text-2xl font-black text-slate-900">
                                ${stats.totalRevenue.toLocaleString("es-MX")}
                            </p>
                        </div>
                    </CardBody>
                </Card>

                <Card className="border border-slate-200 shadow-sm bg-white">
                    <CardBody className="p-5 flex flex-row items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-slate-100 text-[#0F2942] flex items-center justify-center shrink-0">
                            <LuBus size={24} />
                        </div>
                        <div>
                            <p className="text-xs font-semibold uppercase text-slate-400">Ocupación Flota</p>
                            <p className="text-2xl font-black text-slate-900">
                                {stats.soldSeats} <span className="text-sm font-medium text-slate-400">/ {stats.totalCapacity}</span>
                            </p>
                        </div>
                    </CardBody>
                </Card>

                <Card className="border border-slate-200 shadow-sm bg-white">
                    <CardBody className="p-5 flex flex-row items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-slate-100 text-[#0F2942] flex items-center justify-center shrink-0">
                            <LuMapPin size={24} />
                        </div>
                        <div>
                            <p className="text-xs font-semibold uppercase text-slate-400">Rutas Activas</p>
                            <p className="text-2xl font-black text-slate-900">
                                {activeRoutes.length} <span className="text-sm font-medium text-slate-400">/ {routes.length}</span>
                            </p>
                        </div>
                    </CardBody>
                </Card>

                <Card className="border border-slate-200 shadow-sm bg-white">
                    <CardBody className="p-5 flex flex-row items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                            <LuShieldCheck size={24} />
                        </div>
                        <div>
                            <p className="text-xs font-semibold uppercase text-slate-400">INEs por Revisar</p>
                            <p className="text-2xl font-black text-slate-900">{stats.pendingUsers}</p>
                        </div>
                    </CardBody>
                </Card>
            </div>

            {feedback && (
                <div
                    className={`p-4 rounded-xl border text-sm ${feedback.type === "success"
                        ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                        : "bg-amber-50 border-amber-300 text-amber-900"
                        }`}
                >
                    {feedback.text}
                </div>
            )}

            <Tabs
                aria-label="Módulos de Administración"
                size="lg"
                classNames={{
                    tabList: "bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm",
                    cursor: "bg-[#0F2942]",
                    tabContent: "group-data-[selected=true]:text-white font-semibold",
                }}
            >
                <Tab
                    key="verifications"
                    title={
                        <div className="flex items-center gap-2">
                            <LuUsers size={16} />
                            <span>Verificación INE y Roles ({stats.pendingUsers})</span>
                        </div>
                    }
                >
                    <Card className="border border-slate-200 shadow-sm bg-white mt-4">
                        <CardHeader className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                            <h2 className="font-bold text-slate-900">
                                Control de Identificaciones (AWS S3) y Roles de Operador
                            </h2>
                            <span className="text-xs text-slate-500">
                                {managedUsers.length} usuarios gestionables
                            </span>
                        </CardHeader>
                        <CardBody className="p-6">
                            {managedUsers.length === 0 ? (
                                <p className="text-sm text-slate-500 text-center py-8">
                                    No hay otros usuarios registrados todavía.
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    {managedUsers.map((member) => {
                                        const isMemberAdmin = Boolean(member.userRoles?.includes("Admin"));
                                        const badge =
                                            VERIFICATION_UI[member.verificationStatus] || VERIFICATION_UI.UNVERIFIED;

                                        return (
                                            <div
                                                key={member.userId}
                                                className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-4"
                                            >
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className="font-bold text-slate-900">
                                                            {member.userFullName}
                                                        </span>
                                                        {isMemberAdmin ? (
                                                            <Chip
                                                                size="sm"
                                                                color="warning"
                                                                variant="solid"
                                                                className="font-bold text-[#091B30]"
                                                            >
                                                                Operador Admin
                                                            </Chip>
                                                        ) : (
                                                            <Chip
                                                                size="sm"
                                                                color={badge.color}
                                                                variant="flat"
                                                                className="font-semibold"
                                                            >
                                                                {badge.label}
                                                            </Chip>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-slate-500">{member.userEmail}</p>
                                                </div>

                                                <div className="flex items-center gap-2 flex-wrap">
                                                    {!isMemberAdmin && (
                                                        <>
                                                            {member.idDocumentUrl ? (
                                                                <Button
                                                                    as="a"
                                                                    href={member.idDocumentUrl}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    size="sm"
                                                                    variant="bordered"
                                                                    className="border-[#0F2942] text-[#0F2942] font-semibold"
                                                                    endContent={<LuExternalLink size={14} />}
                                                                >
                                                                    Ver INE en S3
                                                                </Button>
                                                            ) : (
                                                                <span className="text-xs text-slate-400 italic px-2">
                                                                    Sin documento adjunto
                                                                </span>
                                                            )}

                                                            {member.idDocumentUrl && (
                                                                <>
                                                                    <Button
                                                                        size="sm"
                                                                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                                                                        startContent={<LuCircleCheck size={15} />}
                                                                        isDisabled={
                                                                            busyId === member.userId ||
                                                                            member.verificationStatus === "VERIFIED"
                                                                        }
                                                                        onPress={() =>
                                                                            handleVerificationDecision(member.userId, "VERIFIED")
                                                                        }
                                                                    >
                                                                        Aprobar
                                                                    </Button>

                                                                    <Button
                                                                        size="sm"
                                                                        variant="flat"
                                                                        className="bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold"
                                                                        startContent={<LuX size={15} />}
                                                                        isDisabled={
                                                                            busyId === member.userId ||
                                                                            member.verificationStatus === "REJECTED"
                                                                        }
                                                                        onPress={() =>
                                                                            handleVerificationDecision(member.userId, "REJECTED")
                                                                        }
                                                                    >
                                                                        Rechazar
                                                                    </Button>
                                                                </>
                                                            )}
                                                        </>
                                                    )}

                                                    <Button
                                                        size="sm"
                                                        variant={isMemberAdmin ? "flat" : "bordered"}
                                                        className={
                                                            isMemberAdmin
                                                                ? "bg-red-50 hover:bg-red-100 text-red-700 font-semibold"
                                                                : "border-slate-300 text-slate-700 hover:border-[#0F2942] hover:text-[#0F2942] font-semibold"
                                                        }
                                                        startContent={<LuShieldCheck size={15} />}
                                                        isDisabled={busyId === member.userId}
                                                        onPress={() => handleToggleAdminRole(member)}
                                                    >
                                                        {isMemberAdmin ? "Quitar Admin" : "Hacer Admin"}
                                                    </Button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </CardBody>
                    </Card>
                </Tab>

                <Tab
                    key="routes"
                    title={
                        <div className="flex items-center gap-2">
                            <LuMapPin size={16} />
                            <span>Rutas ({routes.length})</span>
                        </div>
                    }
                >
                    <div className="space-y-6 mt-4">
                        <Card className="border border-slate-200 shadow-sm bg-white">
                            <CardHeader className="px-6 py-4 border-b border-slate-100">
                                <h2 className="font-bold text-slate-900">Registrar Nueva Ruta Estatal</h2>
                            </CardHeader>
                            <CardBody className="p-6">
                                <form onSubmit={handleCreateRoute} className="grid grid-cols-1 md:grid-cols-5 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold uppercase text-[#0F2942] mb-1.5">
                                            Estado de Origen
                                        </label>
                                        <select
                                            value={originState}
                                            onChange={(e) => setOriginState(e.target.value)}
                                            className="w-full rounded-lg bg-slate-50 border border-slate-300 px-3 py-2.5 text-sm text-slate-900"
                                            required
                                        >
                                            <option value="">Seleccionar estado...</option>
                                            {MEXICAN_STATES.map((st) => (
                                                <option key={st} value={st}>
                                                    {st}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold uppercase text-[#0F2942] mb-1.5">
                                            Estado de Destino
                                        </label>
                                        <select
                                            value={destinationState}
                                            onChange={(e) => setDestinationState(e.target.value)}
                                            className="w-full rounded-lg bg-slate-50 border border-slate-300 px-3 py-2.5 text-sm text-slate-900"
                                            required
                                        >
                                            <option value="">Seleccionar estado...</option>
                                            {MEXICAN_STATES.map((st) => (
                                                <option key={st} value={st}>
                                                    {st}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold uppercase text-[#0F2942] mb-1.5">
                                            Duración (hrs)
                                        </label>
                                        <input
                                            type="number"
                                            min={1}
                                            max={48}
                                            value={estimatedHours}
                                            onChange={(e) => setEstimatedHours(e.target.value)}
                                            className="w-full rounded-lg bg-slate-50 border border-slate-300 px-3 py-2 text-sm text-slate-900"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold uppercase text-[#0F2942] mb-1.5">
                                            Tarifa base ($ MXN)
                                        </label>
                                        <input
                                            type="number"
                                            min={50}
                                            step={50}
                                            value={basePrice}
                                            onChange={(e) => setBasePrice(e.target.value)}
                                            className="w-full rounded-lg bg-slate-50 border border-slate-300 px-3 py-2 text-sm text-slate-900"
                                            required
                                        />
                                    </div>

                                    <div className="flex items-end">
                                        <Button
                                            type="submit"
                                            isDisabled={creatingRoute}
                                            startContent={<LuPlus size={16} />}
                                            className="w-full bg-[#0F2942] hover:bg-[#163A5F] text-white font-bold h-[42px]"
                                        >
                                            {creatingRoute ? "Guardando..." : "Agregar Ruta"}
                                        </Button>
                                    </div>
                                </form>
                            </CardBody>
                        </Card>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {routes.map((route) => (
                                <Card key={route.routeId} className="border border-slate-200 shadow-sm bg-white">
                                    <CardBody className="p-5 flex flex-row items-center justify-between gap-4">
                                        <div>
                                            <div className="flex items-center gap-2 font-extrabold text-slate-900">
                                                <span>{route.originState}</span>
                                                <LuArrowRight size={16} className="text-amber-500" />
                                                <span>{route.destinationState}</span>
                                            </div>
                                            <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
                                                <span className="inline-flex items-center gap-1">
                                                    <LuClock size={12} /> {route.estimatedHours} hrs
                                                </span>
                                                <span>•</span>
                                                <span
                                                    className={
                                                        route.isActive
                                                            ? "text-emerald-700 font-semibold"
                                                            : "text-slate-400 font-semibold"
                                                    }
                                                >
                                                    {route.isActive ? "Activa en cartelera" : "Pausada"}
                                                </span>
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <Button
                                                size="sm"
                                                variant="bordered"
                                                isDisabled={busyId === route.routeId}
                                                onPress={() => handleToggleRoute(route)}
                                            >
                                                {route.isActive ? "Pausar" : "Activar"}
                                            </Button>
                                            <Button
                                                size="sm"
                                                isIconOnly
                                                variant="flat"
                                                className="bg-slate-100 text-slate-700 hover:bg-amber-100"
                                                isDisabled={busyId === route.routeId}
                                                onPress={() => handleDeleteRoute(route.routeId)}
                                                title="Eliminar ruta"
                                            >
                                                <LuTrash2 size={15} />
                                            </Button>
                                        </div>
                                    </CardBody>
                                </Card>
                            ))}
                        </div>
                    </div>
                </Tab>

                <Tab
                    key="trips"
                    title={
                        <div className="flex items-center gap-2">
                            <LuBus size={16} />
                            <span>Viajes Programados ({trips.length})</span>
                        </div>
                    }
                >
                    <div className="space-y-6 mt-4">
                        <Card className="border border-slate-200 shadow-sm bg-white">
                            <CardHeader className="px-6 py-4 border-b border-slate-100">
                                <h2 className="font-bold text-slate-900">
                                    Programar Nuevo Viaje (32 Asientos Automáticos)
                                </h2>
                            </CardHeader>
                            <CardBody className="p-6">
                                <form onSubmit={handleCreateTrip} className="grid grid-cols-1 md:grid-cols-5 gap-4">
                                    <div className="md:col-span-2">
                                        <label className="block text-xs font-bold uppercase text-[#0F2942] mb-1.5">
                                            Ruta Activa
                                        </label>
                                        <select
                                            value={selectedRouteId}
                                            onChange={(e) => setSelectedRouteId(e.target.value)}
                                            className="w-full rounded-lg bg-slate-50 border border-slate-300 px-3 py-2.5 text-sm text-slate-900"
                                            required
                                        >
                                            <option value="">Selecciona una ruta...</option>
                                            {activeRoutes.map((r) => (
                                                <option key={r.routeId} value={r.routeId}>
                                                    {r.originState} → {r.destinationState} ({r.estimatedHours} hrs)
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold uppercase text-[#0F2942] mb-1.5">
                                            No. de Unidad
                                        </label>
                                        <Input
                                            size="sm"
                                            placeholder="Ej. CH-305"
                                            value={busNumber}
                                            onValueChange={setBusNumber}
                                            variant="bordered"
                                            isRequired
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold uppercase text-[#0F2942] mb-1.5">
                                            Fecha de Salida
                                        </label>
                                        <input
                                            type="date"
                                            value={departureDate}
                                            onChange={(e) => setDepartureDate(e.target.value)}
                                            onClick={(e) => e.currentTarget.showPicker?.()}
                                            className="w-full rounded-lg bg-slate-50 border border-slate-300 px-3 py-2 text-sm text-slate-900 cursor-pointer"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold uppercase text-[#0F2942] mb-1.5">
                                            Hora Salida
                                        </label>
                                        <input
                                            type="time"
                                            value={departureTime}
                                            onChange={(e) => setDepartureTime(e.target.value)}
                                            className="w-full rounded-lg bg-slate-50 border border-slate-300 px-3 py-2 text-sm text-slate-900"
                                            required
                                        />
                                    </div>

                                    <div className="md:col-span-2">
                                        <label className="block text-xs font-bold uppercase text-[#0F2942] mb-1.5">
                                            Tarifa por Boleto ($ MXN)
                                        </label>
                                        <input
                                            type="number"
                                            min={100}
                                            step={50}
                                            value={price}
                                            onChange={(e) => setPrice(e.target.value)}
                                            className="w-full rounded-lg bg-slate-50 border border-slate-300 px-3 py-2 text-sm text-slate-900"
                                            required
                                        />
                                    </div>

                                    <div className="md:col-span-3 flex items-end">
                                        <Button
                                            type="submit"
                                            isDisabled={creatingTrip}
                                            startContent={<LuPlus size={16} />}
                                            className="w-full bg-amber-400 hover:bg-amber-500 text-[#091B30] font-bold h-[42px]"
                                        >
                                            {creatingTrip ? "Generando viaje y asientos..." : "Publicar Viaje"}
                                        </Button>
                                    </div>
                                </form>
                            </CardBody>
                        </Card>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {trips.map((trip) => {
                                const soldCount = (trip.tickets || []).filter((t) => t.status === "SOLD").length;
                                const total = trip.totalSeats || 32;

                                return (
                                    <Card key={trip.tripId} className="border border-slate-200 shadow-sm bg-white">
                                        <CardBody className="p-5 flex flex-col justify-between gap-3">
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <div className="flex items-center gap-2 font-extrabold text-slate-900">
                                                        <span>{trip.route?.originState}</span>
                                                        <LuArrowRight size={16} className="text-amber-500" />
                                                        <span>{trip.route?.destinationState}</span>
                                                    </div>
                                                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                                                        <span className="font-semibold text-slate-700">Unidad {trip.busNumber}</span>
                                                        <span>•</span>
                                                        <span className="inline-flex items-center gap-1">
                                                            <LuCalendar size={12} /> {trip.departureDate}
                                                        </span>
                                                        <span>•</span>
                                                        <span className="inline-flex items-center gap-1">
                                                            <LuClock size={12} /> {trip.departureTime} hrs
                                                        </span>
                                                    </p>
                                                </div>

                                                <Chip
                                                    size="sm"
                                                    color={soldCount > 0 ? "success" : "default"}
                                                    variant="flat"
                                                    className="font-semibold"
                                                >
                                                    {soldCount} / {total} vendidos
                                                </Chip>
                                            </div>

                                            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                                                <span className="text-base font-black text-[#0F2942]">
                                                    ${trip.price.toLocaleString("es-MX")} MXN
                                                </span>

                                                <Button
                                                    size="sm"
                                                    variant="flat"
                                                    className="bg-slate-100 text-slate-700 hover:bg-amber-100 font-medium"
                                                    startContent={<LuTrash2 size={14} />}
                                                    isDisabled={busyId === trip.tripId || soldCount > 0}
                                                    onPress={() => handleDeleteTrip(trip.tripId)}
                                                >
                                                    {soldCount > 0 ? "Con boletos vendidos" : "Eliminar viaje"}
                                                </Button>
                                            </div>
                                        </CardBody>
                                    </Card>
                                );
                            })}
                        </div>
                    </div>
                </Tab>
            </Tabs>
        </div>
    );
}