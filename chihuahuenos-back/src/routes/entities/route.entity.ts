import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { Trip } from "../../trips/entities/trip.entity";

@Entity()
export class Route {
    @PrimaryGeneratedColumn("uuid")
    routeId: string;

    @Column("text")
    originState: string;

    @Column("text")
    destinationState: string;

    @Column("float")
    basePrice: number;

    @Column("int", { default: 8 })
    estimatedHours: number;

    @Column("boolean", { default: true })
    isActive: boolean;

    @OneToMany(() => Trip, (trip) => trip.route)
    trips: Trip[];
}