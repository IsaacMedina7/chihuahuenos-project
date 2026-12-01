import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource, Repository } from "typeorm";
import { Ticket, TicketStatus } from "./entities/ticket.entity";
import { User } from "../auth/entities/user.entity";
import { ReserveSeatDto } from "./dto/reserve-seat.dto";
import { PurchaseTicketsDto } from "./dto/purchase-tickets.dto";


@Injectable()
export class TicketsService {
  private readonly RESERVATION_MINUTES = 5;

  constructor(
    @InjectRepository(Ticket)
    private readonly ticketRepository: Repository<Ticket>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly dataSource: DataSource,
  ) { }

  /**
   * Bloquea temporalmente un asiento por 5 minutos usando pessimistic_write
   * para evitar que dos usuarios simultáneos seleccionen el mismo asiento.
   */
  async reserveSeat(dto: ReserveSeatDto, authenticatedUserId?: string) {
    const userId = dto.userId || authenticatedUserId;
    if (!userId) {
      throw new BadRequestException("Se requiere el ID del usuario para reservar un asiento");
    }

    return this.dataSource.transaction(async (manager) => {
      const ticket = await manager
        .createQueryBuilder(Ticket, "ticket")
        .setLock("pessimistic_write")
        .where("ticket.tripId = :tripId", { tripId: dto.tripId })
        .andWhere("ticket.seatNumber = :seatNumber", { seatNumber: dto.seatNumber })
        .getOne();

      if (!ticket) {
        throw new NotFoundException(`El asiento ${dto.seatNumber} no existe en este viaje`);
      }

      const now = new Date();

      if (ticket.status === TicketStatus.SOLD) {
        throw new ConflictException(`El asiento ${dto.seatNumber} ya fue vendido`);
      }

      const isActivelyReservedByOther =
        ticket.status === TicketStatus.RESERVED &&
        ticket.reservedUntil &&
        ticket.reservedUntil > now &&
        ticket.reservedByUserId !== userId;

      if (isActivelyReservedByOther) {
        throw new ConflictException(
          `El asiento ${dto.seatNumber} está siendo reservado por otro pasajero en este momento`,
        );
      }

      ticket.status = TicketStatus.RESERVED;
      ticket.reservedByUserId = userId;
      ticket.reservedUntil = new Date(now.getTime() + this.RESERVATION_MINUTES * 60 * 1000);

      return manager.save(ticket);
    });
  }

  /**
   * Libera un asiento reservado si el usuario lo deselecciona en el mapa.
   */
  async releaseSeat(dto: ReserveSeatDto, authenticatedUserId?: string) {
    const userId = dto.userId || authenticatedUserId;
    if (!userId) {
      throw new BadRequestException("Se requiere el ID del usuario");
    }

    return this.dataSource.transaction(async (manager) => {
      const ticket = await manager
        .createQueryBuilder(Ticket, "ticket")
        .setLock("pessimistic_write")
        .where("ticket.tripId = :tripId", { tripId: dto.tripId })
        .andWhere("ticket.seatNumber = :seatNumber", { seatNumber: dto.seatNumber })
        .getOne();

      if (!ticket) {
        throw new NotFoundException(`El asiento ${dto.seatNumber} no existe`);
      }

      if (ticket.status === TicketStatus.RESERVED && ticket.reservedByUserId === userId) {
        ticket.status = TicketStatus.AVAILABLE;
        ticket.reservedByUserId = null;
        ticket.reservedUntil = null;
        return manager.save(ticket);
      }

      return ticket;
    });
  }

  /**
   * Confirma la compra definitiva de 1 o más asientos dentro de una sola transacción atómica.
   */
  async purchaseTickets(dto: PurchaseTicketsDto, authenticatedUserId?: string) {
    const userId = dto.userId || authenticatedUserId;
    if (!userId) {
      throw new BadRequestException("Se requiere el ID del usuario comprador");
    }

    const buyer = await this.userRepository.findOne({ where: { userId } });
    if (!buyer) {
      throw new NotFoundException("El usuario comprador no existe");
    }

    // Ordenar asientos ascendentemente evita deadlocks entre transacciones simultáneas
    const sortedSeats = [...dto.seats].sort((a, b) => a.seatNumber - b.seatNumber);
    const seatNumbers = sortedSeats.map((s) => s.seatNumber);

    return this.dataSource.transaction(async (manager) => {
      const tickets = await manager
        .createQueryBuilder(Ticket, "ticket")
        .setLock("pessimistic_write")
        .where("ticket.tripId = :tripId", { tripId: dto.tripId })
        .andWhere("ticket.seatNumber IN (:...seatNumbers)", { seatNumbers })
        .orderBy("ticket.seatNumber", "ASC")
        .getMany();

      if (tickets.length !== seatNumbers.length) {
        throw new BadRequestException("Uno o más asientos seleccionados no existen en este viaje");
      }

      const now = new Date();

      for (const ticket of tickets) {
        if (ticket.status === TicketStatus.SOLD) {
          throw new ConflictException(`El asiento ${ticket.seatNumber} acaba de ser comprado por otro usuario`);
        }

        const lockedByOther =
          ticket.status === TicketStatus.RESERVED &&
          ticket.reservedUntil &&
          ticket.reservedUntil > now &&
          ticket.reservedByUserId !== userId;

        if (lockedByOther) {
          throw new ConflictException(`El asiento ${ticket.seatNumber} está bloqueado por otro usuario`);
        }
      }

      const passengerMap = new Map(sortedSeats.map((s) => [s.seatNumber, s.passengerName]));

      for (const ticket of tickets) {
        ticket.status = TicketStatus.SOLD;
        ticket.reservedByUserId = null;
        ticket.reservedUntil = null;
        ticket.passengerName = passengerMap.get(ticket.seatNumber) || buyer.userFullName;
        ticket.buyer = buyer;
      }

      return manager.save(tickets);
    });
  }

  findAll() {
    return this.ticketRepository.find({
      relations: { trip: true, buyer: true },
    });
  }

  findByUser(userId: string) {
    return this.ticketRepository.find({
      where: {
        buyer: { userId },
        status: TicketStatus.SOLD,
      },
      relations: { trip: true },
      order: { seatNumber: "ASC" },
    });
  }
}