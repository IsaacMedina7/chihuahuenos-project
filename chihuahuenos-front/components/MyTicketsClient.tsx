"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button, Card, CardBody, CardHeader, Chip } from "@nextui-org/react";
import {
    LuArrowRight,
    LuBus,
    LuCalendar,
    LuCircleCheck,
    LuClock,
    LuExternalLink,
    LuFileCheck,
    LuShieldAlert,
    LuShieldCheck,
    LuTicket,
    LuUpload,
    LuUser,
} from "react-icons/lu";
import { API_URL } from "@/constants";
import { JwtUserPayload, Ticket, User, VerificationStatus } from "@/entities";
import { getClientToken } from "@/helpers/clientAuth";

interface Props {
    user: JwtUserPayload;
    initialTickets: Ticket[];
    initialProfile: Partial<User> | null;
}

const STATUS_CONFIG: Record<
    VerificationStatus,
    { label: string; color: "default" | "warning" | "success" | "danger"; description: string }
> = {
    UNVERIFIED: {
        label: "Sin verificar",
        color: "default",
        description: "Sube una foto o PDF legible de tu INE o Pasaporte vigente para agilizar tu abordaje.",
    },
    PENDING: {
        label: "En revisión",
        color: "warning",
        description: "Tu documento fue enviado a AWS S3 y está pendiente de validación por un administrador.",
    },
    VERIFIED: {
        label: "Identidad verificada",
        color: "success",
        description: "Tu identificación oficial fue aprobada. Ya cuentas con verificación activa para abordar.",
    },
    REJECTED: {
        label: "Documento rechazado",
        color: "danger",
        description: "La imagen anterior no fue válida o legible. Por favor sube un archivo nuevo.",
    },
};

export default function MyTicketsClient({ user, initialTickets, initialProfile }: Props) {
    const searchParams = useSearchParams();
    const justPurchased = searchParams.get("purchased") === "true";

    const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>(
        initialProfile?.verificationStatus || user.verificationStatus || "UNVERIFIED",
    );
    const [idDocumentUrl, setIdDocumentUrl] = useState<string | null>(
        initialProfile?.idDocumentUrl || null,
    );
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [uploadMessage, setUploadMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

    const statusInfo = STATUS_CONFIG[verificationStatus] || STATUS_CONFIG.UNVERIFIED;

    const handleUploadDocument = async () => {
        if (!selectedFile) {
            setUploadMessage({ type: "error", text: "Selecciona primero una imagen (JPG/PNG) o PDF de tu INE." });
            return;
        }

        const token = getClientToken();
        if (!token) return;

        setUploading(true);
        setUploadMessage(null);

        try {
            const formData = new FormData();
            formData.append("file", selectedFile);

            const res = await fetch(`${API_URL}/auth/users/${user.userId}/verify-id`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
            });

            const data = await res.json();

            if (!res.ok) {
                setUploadMessage({
                    type: "error",
                    text: data?.message || "No se pudo subir el documento. Revisa el formato o tamaño del archivo.",
                });
                setUploading(false);
                return;
            }

            setVerificationStatus(data.verificationStatus || "PENDING");
            if (data.idDocumentUrl) setIdDocumentUrl(data.idDocumentUrl);
            setSelectedFile(null);
            setUploadMessage({
                type: "success",
                text: "Documento cargado correctamente en AWS S3. Estatus actualizado a En revisión.",
            });
        } catch {
            setUploadMessage({ type: "error", text: "Error de conexión al enviar el archivo al servidor." });
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="space-y-8">

            <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">Mi Perfil de Viajero</h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Consulta tus pases de abordar adquiridos y gestiona la verificación de tu identificación oficial.
                    </p>
                </div>

                <Button
                    as={Link}
                    href="/"
                    className="bg-[#0F2942] hover:bg-[#163A5F] text-white font-semibold"
                    startContent={<LuBus size={16} />}
                >
                    Comprar otro boleto
                </Button>
            </div>

            {justPurchased && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 flex items-center gap-3 shadow-sm">
                    <LuCircleCheck size={22} className="text-emerald-600 shrink-0" />
                    <div className="text-sm">
                        <p className="font-bold">¡Compra confirmada con éxito!</p>
                        <p>Tus boletos ya están registrados abajo. Recuerda tener tu INE verificada antes de abordar.</p>
                    </div>
                </div>
            )}

            <Card className="border border-slate-200 shadow-sm bg-white">
                <CardHeader className="bg-[#0F2942] text-white px-6 py-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <LuShieldCheck size={20} className="text-amber-400" />
                        <h2 className="font-bold text-base">Verificación de Identidad Oficial (INE / Pasaporte)</h2>
                    </div>
                    <Chip size="sm" color={statusInfo.color} variant="solid" className="font-semibold">
                        {statusInfo.label}
                    </Chip>
                </CardHeader>

                <CardBody className="p-6 space-y-4">
                    <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700">
                        <LuShieldAlert size={20} className="text-[#0F2942] shrink-0 mt-0.5" />
                        <div className="space-y-1">
                            <p>{statusInfo.description}</p>
                            {idDocumentUrl && (
                                <a
                                    href={idDocumentUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0F2942] hover:underline pt-1"
                                >
                                    <span>Ver documento cargado en AWS S3</span>
                                    <LuExternalLink size={13} />
                                </a>
                            )}
                        </div>
                    </div>

                    {uploadMessage && (
                        <div
                            className={`p-3 rounded-lg border text-sm ${uploadMessage.type === "success"
                                ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                                : "bg-amber-50 border-amber-300 text-amber-900"
                                }`}
                        >
                            {uploadMessage.text}
                        </div>
                    )}

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                        <label className="flex-1 flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border-2 border-dashed border-slate-300 hover:border-[#0F2942] bg-slate-50 cursor-pointer transition">
                            <div className="flex items-center gap-2.5 text-sm text-slate-700 truncate">
                                <LuFileCheck size={18} className="text-[#0F2942] shrink-0" />
                                <span className="truncate font-medium">
                                    {selectedFile ? selectedFile.name : "Seleccionar archivo INE o Pasaporte (JPG, PNG, PDF)..."}
                                </span>
                            </div>
                            <span className="text-xs font-bold text-[#0F2942] bg-white px-2.5 py-1 rounded-md border border-slate-200 shrink-0">
                                Examinar
                            </span>
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,application/pdf"
                                className="hidden"
                                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                            />
                        </label>

                        <Button
                            onPress={handleUploadDocument}
                            isDisabled={!selectedFile || uploading}
                            startContent={<LuUpload size={16} />}
                            className="bg-amber-400 hover:bg-amber-500 text-[#091B30] font-bold h-12 px-6 shrink-0"
                        >
                            {uploading ? "Subiendo a S3..." : "Subir Documento"}
                        </Button>
                    </div>
                </CardBody>
            </Card>

            <section className="space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                        <LuTicket size={22} className="text-[#0F2942]" />
                        <span>Mis Boletos Adquiridos ({initialTickets.length})</span>
                    </h2>
                </div>

                {initialTickets.length === 0 ? (
                    <Card className="border border-slate-200 shadow-sm bg-white">
                        <CardBody className="py-12 text-center space-y-3">
                            <p className="text-slate-600 font-semibold">Aún no tienes boletos comprados en tu historial.</p>
                            <p className="text-xs text-slate-400">
                                Explora los viajes disponibles y selecciona tu asiento en el autobús.
                            </p>
                            <div>
                                <Button as={Link} href="/" className="bg-amber-400 text-[#091B30] font-bold mt-2">
                                    Ver viajes disponibles
                                </Button>
                            </div>
                        </CardBody>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {initialTickets.map((ticket) => {
                            const trip = ticket.trip;
                            const route = trip?.route;

                            return (
                                <Card
                                    key={ticket.ticketId}
                                    className="border border-slate-200 shadow-sm bg-white overflow-hidden"
                                >
                                    <div className="bg-[#0F2942] text-white px-5 py-3 flex items-center justify-between">
                                        <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                                            Pase de Abordar • Unidad {trip?.busNumber || "N/A"}
                                        </span>
                                        <Chip size="sm" color="success" variant="solid" className="font-bold text-white">
                                            Asiento #{String(ticket.seatNumber).padStart(2, "0")}
                                        </Chip>
                                    </div>

                                    <CardBody className="p-5 space-y-4">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="text-lg font-extrabold text-slate-900">
                                                {route?.originState || "Origen"}
                                            </span>
                                            <LuArrowRight size={18} className="text-amber-500" />
                                            <span className="text-lg font-extrabold text-slate-900">
                                                {route?.destinationState || "Destino"}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                                            <div>
                                                <span className="text-slate-400 font-semibold uppercase block">Pasajero</span>
                                                <span className="text-slate-900 font-bold flex items-center gap-1 mt-0.5">
                                                    <LuUser size={13} className="text-[#0F2942]" />
                                                    {ticket.passengerName || user.userFullName}
                                                </span>
                                            </div>

                                            <div>
                                                <span className="text-slate-400 font-semibold uppercase block">Tarifa Pagada</span>
                                                <span className="text-emerald-700 font-extrabold text-sm mt-0.5 block">
                                                    ${(trip?.price ?? 0).toLocaleString("es-MX")} MXN
                                                </span>
                                            </div>

                                            <div>
                                                <span className="text-slate-400 font-semibold uppercase block">Fecha de Salida</span>
                                                <span className="text-slate-800 font-semibold flex items-center gap-1 mt-0.5">
                                                    <LuCalendar size={13} className="text-[#0F2942]" />
                                                    {trip?.departureDate || "Por confirmar"}
                                                </span>
                                            </div>

                                            <div>
                                                <span className="text-slate-400 font-semibold uppercase block">Hora</span>
                                                <span className="text-slate-800 font-semibold flex items-center gap-1 mt-0.5">
                                                    <LuClock size={13} className="text-[#0F2942]" />
                                                    {trip?.departureTime ? `${trip.departureTime} hrs` : "Por confirmar"}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                                            <span>Folio: {ticket.ticketId.slice(0, 8).toUpperCase()}</span>
                                            <span className="text-emerald-700 font-bold uppercase">Boleto Confirmado</span>
                                        </div>
                                    </CardBody>
                                </Card>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}