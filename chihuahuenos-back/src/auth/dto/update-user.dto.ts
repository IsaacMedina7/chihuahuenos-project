import { PartialType } from "@nestjs/mapped-types";
import { IsArray, IsOptional, IsString } from "class-validator";
import { CreateUserDto } from "./create-user.dto";

export class UpdateUserDto extends PartialType(CreateUserDto) {
    @IsOptional()
    @IsString()
    verificationStatus?: string;

    @IsOptional()
    @IsString()
    idDocumentUrl?: string;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    userRoles?: string[];
}