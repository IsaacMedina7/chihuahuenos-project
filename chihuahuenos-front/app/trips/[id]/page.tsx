import { notFound } from "next/navigation";
import { API_URL } from "@/constants";
import { Trip } from "@/entities";
import SeatMapClient from "@/components/SeatMapClient";

export const dynamic = "force-dynamic";

async function getTrip(id: string): Promise<Trip | null> {
    const baseUrl = process.env.INTERNAL_API_URL || API_URL;
    try {
        const res = await fetch(`${baseUrl}/trips/${id}`, { cache: "no-store" });
        if (!res.ok) return null;
        return res.json();
    } catch {
        return null;
    }
}

export default async function TripDetailPage({ params }: { params: { id: string } }) {
    const trip = await getTrip(params.id);
    if (!trip) notFound();

    return <SeatMapClient initialTrip={trip} />;
}