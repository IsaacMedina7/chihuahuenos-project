import { redirect } from "next/navigation";
import { API_URL } from "@/constants";
import { Route, Trip, User } from "@/entities";
import { getServerAuthHeaders, getServerUser } from "@/helpers/session";
import AdminClient from "@/components/AdminClient";

export const dynamic = "force-dynamic";

async function getAdminData() {
    const baseUrl = process.env.INTERNAL_API_URL || API_URL;
    const headers = getServerAuthHeaders();

    try {
        const [routesRes, tripsRes, usersRes] = await Promise.all([
            fetch(`${baseUrl}/routes`, { headers, cache: "no-store" }),
            fetch(`${baseUrl}/trips`, { headers, cache: "no-store" }),
            fetch(`${baseUrl}/auth/users`, { headers, cache: "no-store" }),
        ]);

        const routes: Route[] = routesRes.ok ? await routesRes.json() : [];
        const trips: Trip[] = tripsRes.ok ? await tripsRes.json() : [];
        const users: User[] = usersRes.ok ? await usersRes.json() : [];

        return { routes, trips, users };
    } catch {
        return { routes: [], trips: [], users: [] };
    }
}

export default async function AdminPage() {
    const user = getServerUser();

    if (!user) {
        redirect("/login");
    }

    if (!user.userRoles?.includes("Admin")) {
        redirect("/");
    }

    const { routes, trips, users } = await getAdminData();

    return (
        <AdminClient
            adminUser={user}
            initialRoutes={routes}
            initialTrips={trips}
            initialUsers={users}
        />
    );
}