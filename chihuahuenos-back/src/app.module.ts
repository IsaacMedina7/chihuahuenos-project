import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConfigModule } from "@nestjs/config";
import { AuthModule } from "./auth/auth.module";
import { AwsModule } from "./aws/aws.module";
import { RoutesModule } from "./routes/routes.module";
import { TripsModule } from "./trips/trips.module";
import { TicketsModule } from "./tickets/tickets.module";
import { SeedService } from "./seed/seed.service";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: "postgres",
      host: process.env.DB_HOST || "localhost",
      port: +(process.env.DB_PORT || 5432),
      username: process.env.DB_USERNAME || "postgres",
      password: process.env.DB_PASS || "FinalProject",
      database: process.env.DB_NAME || "chihuaDB",
      entities: [],
      autoLoadEntities: true,
      synchronize: true,
    }),
    AuthModule,
    AwsModule,
    RoutesModule,
    TripsModule,
    TicketsModule,
  ],
  providers: [SeedService],
})
export class AppModule { }