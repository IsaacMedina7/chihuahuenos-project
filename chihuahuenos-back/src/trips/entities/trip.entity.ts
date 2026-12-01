import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { Route } from "../../routes/entities/route.entity";
import { Ticket } from "../../tickets/entities/ticket.entity";

@Entity()
export class Trip {
    @PrimaryGeneratedColumn("uuid")
    tripId: string;

    @Column("text")
    departureDate: string;

    @Column("text")
    departureTime: string;

    @Column("text", { default: "CH-101" })
    busNumber: string;

    @Column("int", { default: 32 })
    totalSeats: number;

    @Column("float")
    price: number;

    @ManyToOne(() => Route, (route) => route.trips, {
        onDelete: "CASCADE",
        eager: true,
    })
    @JoinColumn({ name: "routeId" })
    route: Route;

    @OneToMany(() => Ticket, (ticket) => ticket.trip)
    tickets: Ticket[];
}