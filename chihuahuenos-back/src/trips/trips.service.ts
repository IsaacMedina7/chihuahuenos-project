import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { LessThan, Repository } from "typeorm";
import { Trip } from "./entities/trip.entity";
import { Route } from "../routes/entities/route.entity";
import { Ticket, TicketStatus } from "../tickets/entities/ticket.entity";
import { CreateTripDto } from "./dto/create-trip.dto";
import { UpdateTripDto } from "./dto/update-trip.dto";

@Injectable()
export class TripsService {
  constructor(
    @InjectRepository(Trip)
    private readonly tripRepository: Repository<Trip>,
    @InjectRepository(Route)
    private readonly routeRepository: Repository<Route>,
    @InjectRepository(Ticket)
    private readonly ticketRepository: Repository<Ticket>,
  ) { }

  async create(createTripDto: CreateTripDto) {
    const route = await this.routeRepository.findOne({
      where: { routeId: createTripDto.routeId },
    });
    if (!route) {
      throw new NotFoundException(`La ruta con ID ${createTripDto.routeId} no existe`);
    }

    const totalSeats = createTripDto.totalSeats || 32;
    const trip = this.tripRepository.create({
      departureDate: createTripDto.departureDate,
      departureTime: createTripDto.departureTime,
      busNumber: createTripDto.busNumber || "CH-101",
      totalSeats,
      price: createTripDto.price ?? route.basePrice,
      route,
    });

    const savedTrip = await this.tripRepository.save(trip);

    const ticketsToCreate: Ticket[] = [];
    for (let seat = 1; seat <= totalSeats; seat++) {
      ticketsToCreate.push(
        this.ticketRepository.create({
          seatNumber: seat,
          status: TicketStatus.AVAILABLE,
          trip: savedTrip,
        }),
      );
    }
    await this.ticketRepository.save(ticketsToCreate);

    return this.findOne(savedTrip.tripId);
  }

  async findAll(routeId?: string) {
    const where = routeId ? { route: { routeId } } : {};
    return this.tripRepository.find({
      where,
      relations: { route: true, tickets: true },
      order: { departureDate: "ASC", departureTime: "ASC" },
    });
  }

  async findOne(id: string) {
    // Liberar reservas temporales expiradas antes de devolver los asientos
    await this.ticketRepository.update(
      {
        trip: { tripId: id },
        status: TicketStatus.RESERVED,
        reservedUntil: LessThan(new Date()),
      },
      {
        status: TicketStatus.AVAILABLE,
        reservedByUserId: null,
        reservedUntil: null,
      },
    );

    const trip = await this.tripRepository.findOne({
      where: { tripId: id },
      relations: { route: true, tickets: true },
    });

    if (!trip) throw new NotFoundException(`El viaje con ID ${id} no existe`);

    trip.tickets.sort((a, b) => a.seatNumber - b.seatNumber);
    return trip;
  }

  async update(id: string, updateTripDto: UpdateTripDto) {
    const trip = await this.tripRepository.preload({
      tripId: id,
      ...updateTripDto,
    });
    if (!trip) throw new NotFoundException(`El viaje con ID ${id} no existe`);
    return this.tripRepository.save(trip);
  }

  async remove(id: string) {
    const trip = await this.findOne(id);
    await this.tripRepository.remove(trip);
    return { message: "Viaje eliminado correctamente" };
  }
}