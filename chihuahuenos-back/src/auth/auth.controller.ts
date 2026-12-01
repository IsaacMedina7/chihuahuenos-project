import { Controller, Get, Post, Body, Patch, Param, Res, BadRequestException, UploadedFile, UseInterceptors } from '@nestjs/common';
import { AuthService } from './auth.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { LoginUserDto } from './dto/login-user.dto';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { TOKEN_NAME } from './constants/jwt.constants';
import { FileInterceptor } from '@nestjs/platform-express';
import { AwsService } from '../aws/aws.service';
import { Auth } from './decorators/auth.decorator';
import { ROLES } from './constants/roles.constants';
import 'multer';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly awsService: AwsService,
  ) { }

  @Post('signup')
  signup(@Body() createUserDto: CreateUserDto) {
    return this.authService.registerUser(createUserDto);
  }

  @Post('login')
  async login(@Body() loginUserDto: LoginUserDto, @Res({ passthrough: true }) response: Response) {
    const token = await this.authService.loginUser(loginUserDto);
    response.cookie(TOKEN_NAME, token, {
      httpOnly: false,
      secure: false,
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 24 * 7,
    });
    return token;
  }

  @Auth(ROLES.ADMIN)
  @Get('users')
  findAll() {
    return this.authService.findAllUsers();
  }

  @Auth(ROLES.ADMIN, ROLES.CLIENT)
  @Get('users/:id')
  findOne(@Param('id') id: string) {
    return this.authService.findOneUser(id);
  }

  @Auth(ROLES.ADMIN, ROLES.CLIENT)
  @Patch('users/:id')
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.authService.updateUser(id, updateUserDto);
  }

  @Auth(ROLES.ADMIN, ROLES.CLIENT)
  @Post('users/:id/verify-id')
  @UseInterceptors(FileInterceptor('file'))
  async uploadIdDocument(@Param('id') id: string, @UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Debes adjuntar una imagen o PDF de tu identificación');
    }
    const idDocumentUrl = await this.awsService.uploadFile(file);
    return this.authService.updateUser(id, {
      idDocumentUrl,
      verificationStatus: 'PENDING',
    });
  }
}