import { redirect } from "next/navigation";
import { API_URL } from "@/constants";
import { Ticket, User } from "@/entities";
import { getServerAuthHeaders, getServerUser } from "@/helpers/session";
import MyTicketsClient from "@/components/MyTicketsClient";

export const dynamic = "force-dynamic";

async function getUserTicketsAndProfile(userId: string) {
    const baseUrl = process.env.INTERNAL_API_URL || API_URL;
    const headers = getServerAuthHeaders();

    try {
        const [ticketsRes, profileRes] = await Promise.all([
            fetch(`${baseUrl}/tickets/user/${userId}`, { headers, cache: "no-store" }),
            fetch(`${baseUrl}/auth/users/${userId}`, { headers, cache: "no-store" }),
        ]);

        const tickets: Ticket[] = ticketsRes.ok ? await ticketsRes.json() : [];
        const profile: Partial<User> | null = profileRes.ok ? await profileRes.json() : null;

        return { tickets, profile };
    } catch {
        return { tickets: [], profile: null };
    }
}

export default async function MyTicketsPage() {
    const user = getServerUser();
    if (!user) {
        redirect("/login");
    }

    const { tickets, profile } = await getUserTicketsAndProfile(user.userId);

    return <MyTicketsClient user={user} initialTickets={tickets} initialProfile={profile} />;
}