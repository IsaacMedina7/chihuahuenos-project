import { IsBoolean, IsInt, IsNumber, IsOptional, IsPositive, IsString, MinLength } from "class-validator";

export class CreateRouteDto {
    @IsString()
    @MinLength(2)
    originState: string;

    @IsString()
    @MinLength(2)
    destinationState: string;

    @IsNumber()
    @IsPositive()
    basePrice: number;

    @IsOptional()
    @IsInt()
    @IsPositive()
    estimatedHours?: number;

    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}