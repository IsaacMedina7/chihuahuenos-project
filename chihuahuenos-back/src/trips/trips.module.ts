import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { TripsService } from "./trips.service";
import { TripsController } from "./trips.controller";
import { Trip } from "./entities/trip.entity";
import { Route } from "../routes/entities/route.entity";
import { Ticket } from "../tickets/entities/ticket.entity";

@Module({
  imports: [TypeOrmModule.forFeature([Trip, Route, Ticket])],
  controllers: [TripsController],
  providers: [TripsService],
  exports: [TypeOrmModule, TripsService],
})
export class TripsModule { }