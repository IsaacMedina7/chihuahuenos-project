import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsString, MaxLength, MinLength } from "class-validator";

export class LoginUserDto {
    @ApiProperty({ default: "admin@chihuahuenos.com" })
    @IsEmail()
    userEmail: string;

    @ApiProperty({ default: "Admin1234!" })
    @IsString()
    @MinLength(8)
    @MaxLength(30)
    userPassword: string;
}