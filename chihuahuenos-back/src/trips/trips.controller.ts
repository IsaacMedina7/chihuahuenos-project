import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { TripsService } from "./trips.service";
import { CreateTripDto } from "./dto/create-trip.dto";
import { UpdateTripDto } from "./dto/update-trip.dto";
import { Auth } from "../auth/decorators/auth.decorator";
import { ROLES } from "../auth/constants/roles.constants";

@Controller("trips")
export class TripsController {
  constructor(private readonly tripsService: TripsService) { }

  @Auth(ROLES.ADMIN)
  @Post()
  create(@Body() createTripDto: CreateTripDto) {
    return this.tripsService.create(createTripDto);
  }

  @Get()
  findAll(@Query("routeId") routeId?: string) {
    return this.tripsService.findAll(routeId);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.tripsService.findOne(id);
  }

  @Auth(ROLES.ADMIN)
  @Patch(":id")
  update(@Param("id") id: string, @Body() updateTripDto: UpdateTripDto) {
    return this.tripsService.update(id, updateTripDto);
  }

  @Auth(ROLES.ADMIN)
  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.tripsService.remove(id);
  }
}