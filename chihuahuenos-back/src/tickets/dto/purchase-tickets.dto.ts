import { Type } from "class-transformer";
import { ArrayMinSize, IsArray, IsInt, IsOptional, IsString, IsUUID, Max, Min, MinLength, ValidateNested } from "class-validator";

export class SeatPassengerDto {
    @IsInt()
    @Min(1)
    @Max(48)
    seatNumber: number;

    @IsString()
    @MinLength(2)
    passengerName: string;
}

export class PurchaseTicketsDto {
    @IsUUID()
    tripId: string;

    @IsOptional()
    @IsUUID()
    userId?: string;

    @IsArray()
    @ArrayMinSize(1)
    @ValidateNested({ each: true })
    @Type(() => SeatPassengerDto)
    seats: SeatPassengerDto[];
}