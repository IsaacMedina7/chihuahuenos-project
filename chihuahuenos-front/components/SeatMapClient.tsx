"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card, CardBody, CardHeader, Chip, Input } from "@nextui-org/react";
import { LuArrowLeft, LuBus, LuClock, LuRefreshCw, LuTicket } from "react-icons/lu";
import { GiSteeringWheel } from "react-icons/gi";
import { API_URL } from "@/constants";
import { JwtUserPayload, Ticket, Trip } from "@/entities";
import { getClientToken, getClientUser } from "@/helpers/clientAuth";

interface Props {
    initialTrip: Trip;
}

export default function SeatMapClient({ initialTrip }: Props) {
    const [trip, setTrip] = useState<Trip>(initialTrip);
    const [user, setUser] = useState<JwtUserPayload | null>(null);
    const [passengerNames, setPassengerNames] = useState<Record<number, string>>({});
    const [busySeat, setBusySeat] = useState<number | null>(null);
    const [submittingPurchase, setSubmittingPurchase] = useState(false);
    const [feedback, setFeedback] = useState<{ type: "error" | "info"; text: string } | null>(null);
    const [nowMs, setNowMs] = useState<number>(() => Date.now());
    const router = useRouter();

    const isAdmin = Boolean(user?.userRoles?.includes("Admin"));

    useEffect(() => {
        const currentUser = getClientUser();
        setUser(currentUser);

        if (currentUser && initialTrip.tickets) {
            const preloaded: Record<number, string> = {};
            initialTrip.tickets.forEach((t, idx) => {
                const activeMine =
                    t.status === "RESERVED" &&
                    t.reservedByUserId === currentUser.userId &&
                    t.reservedUntil &&
                    new Date(t.reservedUntil).getTime() > Date.now();
                if (activeMine) {
                    preloaded[t.seatNumber] = idx === 0 ? currentUser.userFullName : "";
                }
            });
            if (Object.keys(preloaded).length > 0) {
                setPassengerNames(preloaded);
            }
        }
    }, [initialTrip.tickets]);

    useEffect(() => {
        const interval = setInterval(() => setNowMs(Date.now()), 1000);
        return () => clearInterval(interval);
    }, []);

    const refreshTrip = async () => {
        try {
            const res = await fetch(`${API_URL}/trips/${trip.tripId}`, { cache: "no-store" });
            if (res.ok) {
                const updated: Trip = await res.json();
                setTrip(updated);
            }
        } catch {
            // Silencioso en recarga
        }
    };

    const myReservedTickets = useMemo(() => {
        if (!user || !trip.tickets) return [];
        return trip.tickets
            .filter(
                (t) =>
                    t.status === "RESERVED" &&
                    t.reservedByUserId === user.userId &&
                    t.reservedUntil &&
                    new Date(t.reservedUntil).getTime() > nowMs,
            )
            .sort((a, b) => a.seatNumber - b.seatNumber);
    }, [trip.tickets, user, nowMs]);

    const remainingSeconds = useMemo(() => {
        if (myReservedTickets.length === 0) return 0;
        const minExp = Math.min(...myReservedTickets.map((t) => new Date(t.reservedUntil!).getTime()));
        return Math.max(0, Math.floor((minExp - nowMs) / 1000));
    }, [myReservedTickets, nowMs]);

    const handleToggleSeat = async (ticket: Ticket) => {
        setFeedback(null);

        if (!user) {
            setFeedback({
                type: "info",
                text: "Inicia sesión para seleccionar y apartar tus asientos en el autobús.",
            });
            return;
        }

        const token = getClientToken();
        if (!token) {
            router.push("/login");
            return;
        }

        const isReservedByMe =
            ticket.status === "RESERVED" &&
            ticket.reservedByUserId === user.userId &&
            ticket.reservedUntil &&
            new Date(ticket.reservedUntil).getTime() > nowMs;

        const isLockedByOther =
            ticket.status === "RESERVED" &&
            ticket.reservedByUserId !== user.userId &&
            ticket.reservedUntil &&
            new Date(ticket.reservedUntil).getTime() > nowMs;

        if (ticket.status === "SOLD" || isLockedByOther) return;

        setBusySeat(ticket.seatNumber);
        try {
            const endpoint = isReservedByMe ? "/tickets/release" : "/tickets/reserve";
            const res = await fetch(`${API_URL}${endpoint}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    tripId: trip.tripId,
                    seatNumber: ticket.seatNumber,
                    userId: user.userId,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                setFeedback({
                    type: "error",
                    text: data?.message || `No se pudo apartar el asiento ${ticket.seatNumber}.`,
                });
                await refreshTrip();
                setBusySeat(null);
                return;
            }

            if (isReservedByMe) {
                setPassengerNames((prev) => {
                    const copy = { ...prev };
                    delete copy[ticket.seatNumber];
                    return copy;
                });
            } else {
                setPassengerNames((prev) => ({
                    ...prev,
                    [ticket.seatNumber]: Object.keys(prev).length === 0 ? user.userFullName : "",
                }));
            }

            await refreshTrip();
        } catch {
            setFeedback({ type: "error", text: "Error de conexión al actualizar el asiento." });
        } finally {
            setBusySeat(null);
        }
    };

    const handleConfirmPurchase = async () => {
        if (!user || myReservedTickets.length === 0) return;

        const token = getClientToken();
        if (!token) {
            router.push("/login");
            return;
        }

        const seatsPayload = myReservedTickets.map((t) => ({
            seatNumber: t.seatNumber,
            passengerName: (passengerNames[t.seatNumber] || "").trim(),
        }));

        const missingName = seatsPayload.find((s) => s.passengerName.length < 2);
        if (missingName) {
            setFeedback({
                type: "error",
                text: `Ingresa el nombre completo del pasajero para el asiento #${missingName.seatNumber}.`,
            });
            return;
        }

        setSubmittingPurchase(true);
        setFeedback(null);

        try {
            const res = await fetch(`${API_URL}/tickets/purchase`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    tripId: trip.tripId,
                    userId: user.userId,
                    seats: seatsPayload,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                setFeedback({
                    type: "error",
                    text: data?.message || "No se pudo completar la compra. Verifica disponibilidad.",
                });
                await refreshTrip();
                setSubmittingPurchase(false);
                return;
            }

            router.push(isAdmin ? "/admin" : "/my-tickets?purchased=true");
            router.refresh();
        } catch {
            setFeedback({ type: "error", text: "Error de red al procesar la compra." });
            setSubmittingPurchase(false);
        }
    };

    const seatRows = useMemo(() => {
        const sorted = [...(trip.tickets || [])].sort((a, b) => a.seatNumber - b.seatNumber);
        const rows: Ticket[][] = [];
        for (let i = 0; i < sorted.length; i += 4) {
            rows.push(sorted.slice(i, i + 4));
        }
        return rows;
    }, [trip.tickets]);

    const totalAmount = myReservedTickets.length * trip.price;
    const minutes = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
    const seconds = String(remainingSeconds % 60).padStart(2, "0");

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div>
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2942] hover:underline"
                    >
                        <LuArrowLeft size={14} />
                        <span>Volver a horarios y viajes</span>
                    </Link>
                    <h1 className="text-2xl font-extrabold text-slate-900 mt-1 flex items-center gap-2 flex-wrap">
                        <span>{trip.route.originState}</span>
                        <span className="text-amber-500">→</span>
                        <span>{trip.route.destinationState}</span>
                    </h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        Salida: <strong className="text-slate-700">{trip.departureDate}</strong> a las{" "}
                        <strong className="text-slate-700">{trip.departureTime} hrs</strong> • Unidad{" "}
                        <strong className="text-slate-700">{trip.busNumber}</strong>
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <Button
                        size="sm"
                        variant="bordered"
                        startContent={<LuRefreshCw size={14} />}
                        onPress={refreshTrip}
                    >
                        Actualizar mapa
                    </Button>
                    <div className="text-right">
                        <span className="block text-[11px] uppercase text-slate-400 font-semibold">Tarifa por asiento</span>
                        <span className="text-2xl font-black text-[#0F2942]">
                            ${trip.price.toLocaleString("es-MX")} MXN
                        </span>
                    </div>
                </div>
            </div>

            {feedback && (
                <div
                    className={`p-4 rounded-xl border text-sm flex items-center justify-between gap-4 ${feedback.type === "error"
                        ? "bg-red-50 border-red-300 text-red-800"
                        : "bg-amber-50 border-amber-300 text-amber-900"
                        }`}
                >
                    <span>{feedback.text}</span>
                    {!user && (
                        <Button
                            as={Link}
                            href="/login"
                            size="sm"
                            className="bg-[#0F2942] text-white font-semibold shrink-0"
                        >
                            Iniciar Sesión
                        </Button>
                    )}
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <Card className="lg:col-span-7 border border-slate-200 shadow-sm">
                    <CardHeader className="flex flex-wrap items-center justify-between gap-2 px-6 pt-5 pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-2">
                            <LuBus size={20} className="text-[#0F2942]" />
                            <h2 className="font-bold text-slate-900">Selección de Asientos (32 Plazas)</h2>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs">
                            <span className="flex items-center gap-1.5">
                                <span className="w-3.5 h-3.5 rounded bg-white border-2 border-slate-300 inline-block" />
                                Disponible
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="w-3.5 h-3.5 rounded bg-[#0F2942] inline-block" />
                                Tu selección
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="w-3.5 h-3.5 rounded bg-amber-400 inline-block" />
                                Apartado
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="w-3.5 h-3.5 rounded bg-slate-300 inline-block" />
                                Vendido
                            </span>
                        </div>
                    </CardHeader>

                    <CardBody className="p-6">
                        <div className="max-w-sm mx-auto bg-slate-100 rounded-t-[2.5rem] rounded-b-2xl border-2 border-slate-300 p-5 shadow-inner">
                            <div className="flex items-center justify-between pb-4 mb-4 border-b-2 border-dashed border-slate-300">
                                <div className="flex items-center gap-2 bg-slate-200 px-3 py-1.5 rounded-lg text-slate-700 text-xs font-semibold">
                                    <GiSteeringWheel size={18} className="text-[#0F2942]" />
                                    <span>Operador</span>
                                </div>
                                <span className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">
                                    Acceso →
                                </span>
                            </div>

                            <div className="space-y-2.5">
                                {seatRows.map((row, rowIdx) => {
                                    const leftPair = row.slice(0, 2);
                                    const rightPair = row.slice(2, 4);

                                    const renderSeat = (ticket: Ticket) => {
                                        const isMine =
                                            Boolean(user) &&
                                            ticket.status === "RESERVED" &&
                                            ticket.reservedByUserId === user?.userId &&
                                            Boolean(ticket.reservedUntil) &&
                                            new Date(ticket.reservedUntil!).getTime() > nowMs;

                                        const isOtherReserved =
                                            ticket.status === "RESERVED" &&
                                            !isMine &&
                                            Boolean(ticket.reservedUntil) &&
                                            new Date(ticket.reservedUntil!).getTime() > nowMs;

                                        const isSold = ticket.status === "SOLD";
                                        const isDisabled = isSold || isOtherReserved || busySeat === ticket.seatNumber;

                                        let seatStyle =
                                            "bg-white border-slate-300 text-slate-800 hover:border-[#0F2942] hover:bg-slate-50 cursor-pointer";
                                        if (isMine) {
                                            seatStyle = "bg-[#0F2942] border-[#0F2942] text-white shadow-md cursor-pointer";
                                        } else if (isOtherReserved) {
                                            seatStyle = "bg-amber-100 border-amber-400 text-amber-900 cursor-not-allowed";
                                        } else if (isSold) {
                                            seatStyle = "bg-slate-300 border-slate-300 text-slate-500 cursor-not-allowed";
                                        }

                                        return (
                                            <button
                                                key={ticket.ticketId}
                                                type="button"
                                                disabled={isDisabled}
                                                onClick={() => handleToggleSeat(ticket)}
                                                title={
                                                    isSold
                                                        ? "Asiento vendido"
                                                        : isOtherReserved
                                                            ? "Reservado temporalmente por otro usuario"
                                                            : isMine
                                                                ? "Clic para liberar asiento"
                                                                : `Seleccionar asiento ${ticket.seatNumber}`
                                                }
                                                className={`relative w-12 h-12 rounded-lg border-2 flex flex-col items-center justify-center font-bold text-xs transition ${seatStyle}`}
                                            >
                                                <span className="w-7 h-1 rounded-full bg-current opacity-30 mb-1" />
                                                <span>{String(ticket.seatNumber).padStart(2, "0")}</span>
                                            </button>
                                        );
                                    };

                                    return (
                                        <div key={rowIdx} className="flex items-center justify-between gap-2">
                                            <div className="flex gap-2">{leftPair.map(renderSeat)}</div>
                                            <div className="text-[10px] font-semibold text-slate-400 select-none">
                                                F{rowIdx + 1}
                                            </div>
                                            <div className="flex gap-2">{rightPair.map(renderSeat)}</div>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="mt-5 pt-3 border-t border-slate-300 text-center text-[11px] text-slate-500 font-medium">
                                Sanitarios • Aire Acondicionado • Wi-Fi a bordo
                            </div>
                        </div>
                    </CardBody>
                </Card>

                <Card className="lg:col-span-5 border border-slate-200 shadow-sm sticky top-24">
                    <CardHeader className="bg-[#0F2942] text-white px-6 py-4 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <LuTicket size={20} className="text-amber-400" />
                            <h2 className="font-bold text-base">Resumen de Reservación</h2>
                        </div>
                        {myReservedTickets.length > 0 && (
                            <Chip
                                size="sm"
                                color="warning"
                                variant="solid"
                                startContent={<LuClock size={14} />}
                                className="font-bold text-slate-950"
                            >
                                {minutes}:{seconds}
                            </Chip>
                        )}
                    </CardHeader>

                    <CardBody className="p-6 space-y-5">
                        {isAdmin && (
                            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 leading-relaxed">
                                <strong>Modo Operador (Taquilla):</strong> Estás operando con perfil de administrador. Los boletos que emitas aquí quedarán registrados bajo tu cuenta operativa.
                            </div>
                        )}

                        {myReservedTickets.length === 0 ? (
                            <div className="py-8 text-center space-y-2">
                                <p className="text-sm font-semibold text-slate-700">Aún no has seleccionado asientos</p>
                                <p className="text-xs text-slate-500">
                                    Haz clic sobre cualquier asiento disponible en el autobús para apartarlo durante 5 minutos.
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                                    Tus asientos seleccionados están protegidos por <strong>{minutes}:{seconds} min</strong> contra compras
                                    simultáneas.
                                </div>

                                <div className="space-y-3">
                                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                        Datos de los pasajeros ({myReservedTickets.length})
                                    </p>
                                    {myReservedTickets.map((ticket) => (
                                        <div key={ticket.ticketId} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="font-bold text-[#0F2942]">
                                                    Asiento #{String(ticket.seatNumber).padStart(2, "0")}
                                                </span>
                                                <span className="font-semibold text-slate-600">
                                                    ${trip.price.toLocaleString("es-MX")}
                                                </span>
                                            </div>
                                            <Input
                                                size="sm"
                                                label="Nombre completo del pasajero"
                                                placeholder="Como aparece en su INE"
                                                value={passengerNames[ticket.seatNumber] ?? ""}
                                                onValueChange={(val) =>
                                                    setPassengerNames((prev) => ({ ...prev, [ticket.seatNumber]: val }))
                                                }
                                                variant="bordered"
                                                isRequired
                                            />
                                        </div>
                                    ))}
                                </div>

                                <div className="pt-4 border-t border-slate-200 space-y-2 text-sm">
                                    <div className="flex justify-between text-slate-600">
                                        <span>
                                            Boletos ({myReservedTickets.length} × ${trip.price.toLocaleString("es-MX")})
                                        </span>
                                        <span>${totalAmount.toLocaleString("es-MX")} MXN</span>
                                    </div>
                                    <div className="flex justify-between text-lg font-black text-slate-900 pt-1">
                                        <span>Total a pagar</span>
                                        <span className="text-emerald-700">${totalAmount.toLocaleString("es-MX")} MXN</span>
                                    </div>
                                </div>

                                <Button
                                    size="lg"
                                    className="w-full bg-emerald-600 hover:bg-emerald-700 font-bold text-white shadow-md"
                                    isDisabled={submittingPurchase}
                                    onPress={handleConfirmPurchase}
                                >
                                    {submittingPurchase ? "Procesando boletos..." : "Confirmar y Comprar Boletos"}
                                </Button>
                            </>
                        )}
                    </CardBody>
                </Card>
            </div>
        </div>
    );
}