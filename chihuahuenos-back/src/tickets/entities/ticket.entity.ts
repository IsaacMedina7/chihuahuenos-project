import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Trip } from "../../trips/entities/trip.entity";
import { User } from "../../auth/entities/user.entity";

export enum TicketStatus {
    AVAILABLE = "AVAILABLE",
    RESERVED = "RESERVED",
    SOLD = "SOLD",
}

@Entity()
export class Ticket {
    @PrimaryGeneratedColumn("uuid")
    ticketId: string;

    @Column("int")
    seatNumber: number;

    @Column("text", { default: TicketStatus.AVAILABLE })
    status: TicketStatus;

    @Column("text", { nullable: true })
    reservedByUserId: string | null;

    @Column("timestamp", { nullable: true })
    reservedUntil: Date | null;

    @Column("text", { nullable: true })
    passengerName: string | null;

    @ManyToOne(() => Trip, (trip) => trip.tickets, {
        onDelete: "CASCADE",
    })
    @JoinColumn({ name: "tripId" })
    trip: Trip;

    @ManyToOne(() => User, {
        nullable: true,
        onDelete: "SET NULL",
    })
    @JoinColumn({ name: "buyerId" })
    buyer: User | null;
}