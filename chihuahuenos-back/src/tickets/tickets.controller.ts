import { Body, Controller, Get, Param, Post, Req } from "@nestjs/common";
import { TicketsService } from "./tickets.service";
import { ReserveSeatDto } from "./dto/reserve-seat.dto";
import { PurchaseTicketsDto } from "./dto/purchase-tickets.dto";
import { Auth } from "../auth/decorators/auth.decorator";
import { ROLES } from "../auth/constants/roles.constants";

@Controller("tickets")
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) { }

  @Auth(ROLES.ADMIN, ROLES.CLIENT)
  @Post("reserve")
  reserve(@Body() reserveSeatDto: ReserveSeatDto, @Req() req: any) {
    return this.ticketsService.reserveSeat(reserveSeatDto, req.user?.userId);
  }

  @Auth(ROLES.ADMIN, ROLES.CLIENT)
  @Post("release")
  release(@Body() reserveSeatDto: ReserveSeatDto, @Req() req: any) {
    return this.ticketsService.releaseSeat(reserveSeatDto, req.user?.userId);
  }

  @Auth(ROLES.ADMIN, ROLES.CLIENT)
  @Post("purchase")
  purchase(@Body() purchaseTicketsDto: PurchaseTicketsDto, @Req() req: any) {
    return this.ticketsService.purchaseTickets(purchaseTicketsDto, req.user?.userId);
  }

  @Auth(ROLES.ADMIN)
  @Get()
  findAll() {
    return this.ticketsService.findAll();
  }

  @Auth(ROLES.ADMIN, ROLES.CLIENT)
  @Get("user/:userId")
  findByUser(@Param("userId") userId: string) {
    return this.ticketsService.findByUser(userId);
  }
}