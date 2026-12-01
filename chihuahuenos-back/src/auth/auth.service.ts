import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { LoginUserDto } from './dto/login-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private userRepository: Repository<User>,
    private jwtService: JwtService,
  ) { }

  async registerUser(createUserDto: CreateUserDto) {
    const roles = createUserDto.userRoles || ['Client'];
    if (roles.includes('Admin')) {
      throw new BadRequestException('No puedes registrarte como Admin');
    }
    const existing = await this.userRepository.findOne({
      where: { userEmail: createUserDto.userEmail },
    });
    if (existing) {
      throw new BadRequestException('El correo ya está registrado');
    }

    createUserDto.userPassword = bcrypt.hashSync(createUserDto.userPassword, 5);
    createUserDto.userRoles = ['Client'];
    const user = await this.userRepository.save(createUserDto);
    const { userPassword, ...result } = user;
    return result;
  }

  async loginUser(loginUserDto: LoginUserDto) {
    const user = await this.userRepository.findOne({
      where: { userEmail: loginUserDto.userEmail },
    });
    if (!user) {
      throw new UnauthorizedException('No estás autorizado');
    }
    const match = await bcrypt.compare(loginUserDto.userPassword, user.userPassword);
    if (!match) {
      throw new UnauthorizedException('No estás autorizado');
    }

    const payload = {
      userId: user.userId,
      userEmail: user.userEmail,
      userFullName: user.userFullName,
      userRoles: user.userRoles,
      verificationStatus: user.verificationStatus,
    };
    return this.jwtService.sign(payload);
  }

  async findAllUsers() {
    const users = await this.userRepository.find();
    return users.map(({ userPassword, ...rest }) => rest);
  }

  async findOneUser(id: string) {
    const user = await this.userRepository.findOne({ where: { userId: id } });
    if (!user) {
      throw new NotFoundException(`El usuario con ID ${id} no existe`);
    }
    const { userPassword, ...rest } = user;
    return rest;
  }

  async updateUser(id: string, updateUserDto: UpdateUserDto) {
    if (updateUserDto.userPassword) {
      updateUserDto.userPassword = bcrypt.hashSync(updateUserDto.userPassword, 5);
    }

    const newUserData = await this.userRepository.preload({
      userId: id,
      ...updateUserDto,
    });

    if (!newUserData) {
      throw new NotFoundException(`El usuario con ID ${id} no existe`);
    }

    await this.userRepository.save(newUserData);
    const { userPassword, ...rest } = newUserData;
    return rest;
  }
}