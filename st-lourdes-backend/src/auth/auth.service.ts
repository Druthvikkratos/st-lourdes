import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/sequelize';
import * as bcrypt from 'bcrypt';
import { User } from '../database/models/user.model';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User) private userModel: typeof User,
    private jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.userModel.findOne({
      where: { email: dto.email.toLowerCase().trim() },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await bcrypt.compare(dto.password, user.password);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    const userJson = user.toJSON();
    delete userJson.password;

    return { accessToken, user: userJson };
  }

  async registerPublicEmployee(dto: {
    name: string;
    email: string;
    password: string;
    mobile: string;
    employeeId: string;
    companyName?: string;
    department?: string;
  }) {
    const email = dto.email.toLowerCase().trim();
    const exists = await this.userModel.findOne({ where: { email } });
    if (exists) throw new UnauthorizedException('Email is already registered');

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const user = await this.userModel.create({
      name: dto.name.trim(),
      email,
      password: hashedPassword,
      mobile: dto.mobile.trim(),
      role: 'EMPLOYEE',
      employeeId: dto.employeeId.trim(),
      companyName: dto.companyName?.trim() || 'Individual / Corporate Guest',
      department: dto.department?.trim() || 'General',
    });

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
    const userJson = user.toJSON();
    delete userJson.password;
    return { accessToken, user: userJson };
  }
}