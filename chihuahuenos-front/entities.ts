export type TicketStatus = "AVAILABLE" | "RESERVED" | "SOLD";

export type VerificationStatus = "UNVERIFIED" | "PENDING" | "VERIFIED" | "REJECTED";

export interface User {
    userId: string;
    userFullName: string;
    userEmail: string;
    userRoles: string[];
    idDocumentUrl: string | null;
    verificationStatus: VerificationStatus;
}

export interface Route {
    routeId: string;
    originState: string;
    destinationState: string;
    basePrice: number;
    estimatedHours: number;
    isActive: boolean;
    trips?: Trip[];
}

export interface Ticket {
    ticketId: string;
    seatNumber: number;
    status: TicketStatus;
    reservedByUserId: string | null;
    reservedUntil: string | null;
    passengerName: string | null;
    trip?: Trip;
    buyer?: User | null;
}

export interface Trip {
    tripId: string;
    departureDate: string;
    departureTime: string;
    busNumber: string;
    totalSeats: number;
    price: number;
    route: Route;
    tickets?: Ticket[];
}

export interface JwtUserPayload {
    userId: string;
    userEmail: string;
    userFullName: string;
    userRoles: string[];
    verificationStatus: VerificationStatus;
    exp?: number;
}