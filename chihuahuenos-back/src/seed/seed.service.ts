import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import * as bcrypt from "bcrypt";
import { User } from "../auth/entities/user.entity";
import { Route } from "../routes/entities/route.entity";
import { TripsService } from "../trips/trips.service";

@Injectable()
export class SeedService implements OnModuleInit {
    private readonly logger = new Logger(SeedService.name);

    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        @InjectRepository(Route)
        private readonly routeRepository: Repository<Route>,
        private readonly tripsService: TripsService,
    ) { }

    async onModuleInit() {
        await this.seedUsers();
        await this.seedRoutesAndTrips();
    }

    private async seedUsers() {
        const adminEmail = "admin@chihuahuenos.com";
        const existingAdmin = await this.userRepository.findOne({ where: { userEmail: adminEmail } });

        if (!existingAdmin) {
            await this.userRepository.save([
                {
                    userFullName: "Administrador Chihuahueños",
                    userEmail: adminEmail,
                    userPassword: bcrypt.hashSync("Admin1234!", 5),
                    userRoles: ["Admin"],
                    verificationStatus: "VERIFICADO",
                },
                {
                    userFullName: "Isaac Pasajero Prueba",
                    userEmail: "cliente@chihuahuenos.com",
                    userPassword: bcrypt.hashSync("Cliente1234!", 5),
                    userRoles: ["Client"],
                    verificationStatus: "SIN VERIFICAR",
                },
            ]);
            this.logger.log("Usuarios iniciales creados (admin@chihuahuenos.com / Admin1234!)");
        }
    }

    private async seedRoutesAndTrips() {
        const routesCount = await this.routeRepository.count();
        if (routesCount > 0) return;

        const initialRoutes = [
            { originState: "Oaxaca", destinationState: "Puebla", basePrice: 650, estimatedHours: 5 },
            { originState: "Chihuahua", destinationState: "Nuevo León", basePrice: 1250, estimatedHours: 11 },
            { originState: "Baja California Norte", destinationState: "Baja California Sur", basePrice: 1450, estimatedHours: 14 },
            { originState: "Chihuahua", destinationState: "CDMX", basePrice: 1850, estimatedHours: 18 },
        ];

        const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split("T")[0];
        const dayAfter = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString().split("T")[0];

        for (let i = 0; i < initialRoutes.length; i++) {
            const savedRoute = await this.routeRepository.save(this.routeRepository.create(initialRoutes[i]));

            await this.tripsService.create({
                routeId: savedRoute.routeId,
                departureDate: tomorrow,
                departureTime: "08:00",
                busNumber: `CH-10${i + 1}`,
                totalSeats: 32,
                price: savedRoute.basePrice,
            });

            await this.tripsService.create({
                routeId: savedRoute.routeId,
                departureDate: dayAfter,
                departureTime: "20:30",
                busNumber: `CH-20${i + 1}`,
                totalSeats: 32,
                price: savedRoute.basePrice,
            });
        }

        this.logger.log("4 rutas obligatorias y 8 corridas iniciales cargadas con 32 asientos cada una.");
    }
}