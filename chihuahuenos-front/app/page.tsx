import { API_URL } from "@/constants";
import { Route, Trip } from "@/entities";
import TripSearchClient from "@/components/TripSearchClient";

export const dynamic = "force-dynamic";

async function getTripsAndRoutes(): Promise<{ trips: Trip[]; routes: Route[] }> {
    const baseUrl = process.env.INTERNAL_API_URL || API_URL;
    try {
        const [tripsRes, routesRes] = await Promise.all([
            fetch(`${baseUrl}/trips`, { cache: "no-store" }),
            fetch(`${baseUrl}/routes`, { cache: "no-store" }),
        ]);

        const trips = tripsRes.ok ? await tripsRes.json() : [];
        const routes = routesRes.ok ? await routesRes.json() : [];
        return { trips, routes };
    } catch {
        return { trips: [], routes: [] };
    }
}

export default async function HomePage() {
    const { trips, routes } = await getTripsAndRoutes();
    return <TripSearchClient initialTrips={trips} routes={routes} />;
}