import { IsInt, IsOptional, IsUUID, Max, Min } from "class-validator";

export class ReserveSeatDto {
    @IsUUID()
    tripId: string;

    @IsInt()
    @Min(1)
    @Max(48)
    seatNumber: number;

    @IsOptional()
    @IsUUID()
    userId?: string;
}