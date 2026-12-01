import { ApiProperty } from "@nestjs/swagger";
import { IsArray, IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class CreateUserDto {
    @ApiProperty({ default: "Isaac Cisneros Medina" })
    @IsString()
    @MinLength(2)
    userFullName: string;

    @ApiProperty({ default: "user@gmail.com" })
    @IsEmail()
    userEmail: string;

    @ApiProperty({ default: "22362gdyb26g" })
    @IsString()
    @MinLength(8)
    @MaxLength(30)
    userPassword: string;

    @ApiProperty({ default: ["Client"], required: false })
    @IsOptional()
    @IsArray()
    @IsIn(["Admin", "Client"], { each: true })
    userRoles?: string[];
}