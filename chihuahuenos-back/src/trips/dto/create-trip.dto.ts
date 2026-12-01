import { IsInt, IsNumber, IsOptional, IsPositive, IsString, IsUUID, Max, Min } from "class-validator";

export class CreateTripDto {
    @IsUUID()
    routeId: string;

    @IsString()
    departureDate: string; // YYYY-MM-DD

    @IsString()
    departureTime: string; // HH:mm

    @IsOptional()
    @IsString()
    busNumber?: string;

    @IsOptional()
    @IsInt()
    @Min(12)
    @Max(48)
    totalSeats?: number;

    @IsOptional()
    @IsNumber()
    @IsPositive()
    price?: number;
}