import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Route } from "./entities/route.entity";
import { CreateRouteDto } from "./dto/create-route.dto";
import { UpdateRouteDto } from "./dto/update-route.dto";

@Injectable()
export class RoutesService {
  constructor(
    @InjectRepository(Route)
    private readonly routeRepository: Repository<Route>,
  ) { }

  create(createRouteDto: CreateRouteDto) {
    const route = this.routeRepository.create(createRouteDto);
    return this.routeRepository.save(route);
  }

  findAll() {
    return this.routeRepository.find({
      order: { originState: "ASC" },
    });
  }

  async findOne(id: string) {
    const route = await this.routeRepository.findOne({
      where: { routeId: id },
      relations: { trips: true },
    });
    if (!route) throw new NotFoundException(`La ruta con ID ${id} no existe`);
    return route;
  }

  async update(id: string, updateRouteDto: UpdateRouteDto) {
    const route = await this.routeRepository.preload({
      routeId: id,
      ...updateRouteDto,
    });
    if (!route) throw new NotFoundException(`La ruta con ID ${id} no existe`);
    return this.routeRepository.save(route);
  }

  async remove(id: string) {
    const route = await this.findOne(id);
    await this.routeRepository.remove(route);
    return { message: "Ruta eliminada correctamente" };
  }
}