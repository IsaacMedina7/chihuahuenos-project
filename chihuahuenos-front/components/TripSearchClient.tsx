"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Button, Card, CardBody, Chip } from "@nextui-org/react";
import { LuArrowRight, LuBus, LuCalendar, LuClock, LuMapPin, LuRotateCcw } from "react-icons/lu";
import { Route, Trip } from "@/entities";

interface Props {
    initialTrips: Trip[];
    routes: Route[];
}

export default function TripSearchClient({ initialTrips, routes }: Props) {
    const [origin, setOrigin] = useState("");
    const [destination, setDestination] = useState("");
    const [date, setDate] = useState("");

    const origins = useMemo(
        () => Array.from(new Set(routes.filter((r) => r.isActive).map((r) => r.originState))).sort(),
        [routes],
    );

    const destinations = useMemo(() => {
        const filtered = origin
            ? routes.filter((r) => r.isActive && r.originState === origin)
            : routes.filter((r) => r.isActive);
        return Array.from(new Set(filtered.map((r) => r.destinationState))).sort();
    }, [routes, origin]);

    const filteredTrips = useMemo(() => {
        return initialTrips.filter((trip) => {
            if (!trip.route?.isActive) return false;
            if (origin && trip.route.originState !== origin) return false;
            if (destination && trip.route.destinationState !== destination) return false;
            if (date && trip.departureDate !== date) return false;
            return true;
        });
    }, [initialTrips, origin, destination, date]);

    const clearFilters = () => {
        setOrigin("");
        setDestination("");
        setDate("");
    };

    return (
        <div className="space-y-8">
            {/* Banner y Buscador */}
            <section className="rounded-2xl bg-gradient-to-r from-[#091B30] via-[#0F2942] to-[#163A5F] p-6 md:p-8 text-white shadow-lg">
                <div className="max-w-2xl mb-6">
                    <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
                        Compra tus boletos de autobús en línea
                    </h1>
                    <p className="text-slate-200 text-sm md:text-base mt-2">
                        Selecciona tu origen, destino y fecha en el calendario para consultar horarios y elegir tu asiento.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-white p-4 rounded-xl shadow-md text-slate-900">
                    <div>
                        <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F2942] mb-1.5">
                            <LuMapPin size={14} className="text-amber-600" />
                            <span>Origen</span>
                        </label>
                        <select
                            value={origin}
                            onChange={(e) => {
                                setOrigin(e.target.value);
                                setDestination("");
                            }}
                            className="w-full rounded-lg bg-slate-50 border border-slate-300 px-3 py-2.5 text-sm text-slate-900 font-medium focus:outline-none focus:border-[#0F2942]"
                        >
                            <option value="">Todos los orígenes</option>
                            {origins.map((st) => (
                                <option key={st} value={st}>
                                    {st}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F2942] mb-1.5">
                            <LuMapPin size={14} className="text-amber-600" />
                            <span>Destino</span>
                        </label>
                        <select
                            value={destination}
                            onChange={(e) => setDestination(e.target.value)}
                            className="w-full rounded-lg bg-slate-50 border border-slate-300 px-3 py-2.5 text-sm text-slate-900 font-medium focus:outline-none focus:border-[#0F2942]"
                        >
                            <option value="">Todos los destinos</option>
                            {destinations.map((st) => (
                                <option key={st} value={st}>
                                    {st}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F2942] mb-1.5">
                            <LuCalendar size={14} className="text-amber-600" />
                            <span>Fecha de salida</span>
                        </label>
                        <input
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            onClick={(e) => e.currentTarget.showPicker?.()}
                            className="w-full rounded-lg bg-slate-50 border border-slate-300 px-3 py-2 text-sm text-slate-900 font-medium cursor-pointer focus:outline-none focus:border-[#0F2942]"
                        />
                    </div>

                    <div className="flex items-end">
                        <Button
                            onPress={clearFilters}
                            variant="flat"
                            startContent={<LuRotateCcw size={16} />}
                            className="w-full bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-bold h-[42px]"
                        >
                            Limpiar filtros
                        </Button>
                    </div>
                </div>
            </section>

            {/* Listado de Viajes */}
            <section className="space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                        <LuBus size={22} className="text-[#0F2942]" />
                        <span>Viajes disponibles ({filteredTrips.length})</span>
                    </h2>
                </div>

                {filteredTrips.length === 0 ? (
                    <Card className="border border-slate-200 shadow-sm">
                        <CardBody className="py-12 text-center text-slate-500">
                            No hay viajes programados con los filtros seleccionados. Prueba limpiando los filtros.
                        </CardBody>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {filteredTrips.map((trip) => {
                            const availableSeats = trip.tickets
                                ? trip.tickets.filter((t) => t.status === "AVAILABLE").length
                                : trip.totalSeats;

                            return (
                                <Card
                                    key={trip.tripId}
                                    className="border border-slate-200 hover:border-[#0F2942] transition shadow-sm bg-white"
                                >
                                    <CardBody className="p-5 flex flex-col justify-between gap-4">
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="text-lg font-extrabold text-slate-900">
                                                        {trip.route.originState}
                                                    </span>
                                                    <LuArrowRight size={18} className="text-amber-500" />
                                                    <span className="text-lg font-extrabold text-slate-900">
                                                        {trip.route.destinationState}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                                                    <LuClock size={13} />
                                                    <span>
                                                        Unidad <strong className="text-slate-700">{trip.busNumber}</strong> • Duración aprox.{" "}
                                                        {trip.route.estimatedHours} hrs
                                                    </span>
                                                </p>
                                            </div>

                                            <Chip
                                                size="sm"
                                                color={availableSeats > 5 ? "success" : availableSeats > 0 ? "warning" : "danger"}
                                                variant="flat"
                                            >
                                                {availableSeats} / {trip.totalSeats} libres
                                            </Chip>
                                        </div>

                                        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                                            <div className="flex gap-4 text-sm">
                                                <div>
                                                    <span className="block text-[11px] uppercase text-slate-400 font-semibold">Fecha</span>
                                                    <span className="font-semibold text-slate-800">{trip.departureDate}</span>
                                                </div>
                                                <div>
                                                    <span className="block text-[11px] uppercase text-slate-400 font-semibold">Salida</span>
                                                    <span className="font-semibold text-slate-800">{trip.departureTime} hrs</span>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <div className="text-right">
                                                    <span className="block text-[11px] uppercase text-slate-400 font-semibold">Tarifa</span>
                                                    <span className="text-xl font-extrabold text-[#0F2942]">
                                                        ${trip.price.toLocaleString("es-MX")}
                                                    </span>
                                                </div>

                                                <Button
                                                    as={Link}
                                                    href={`/trips/${trip.tripId}`}
                                                    className="bg-amber-400 hover:bg-amber-500 font-bold text-[#091B30] shadow-sm"
                                                    isDisabled={availableSeats === 0}
                                                >
                                                    {availableSeats === 0 ? "Agotado" : "Elegir Asientos"}
                                                </Button>
                                            </div>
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