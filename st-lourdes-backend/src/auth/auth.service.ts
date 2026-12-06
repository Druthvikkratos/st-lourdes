import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/sequelize';
import * as bcrypt from 'bcrypt';
import { User } from '../database/models/user.model';
import { LoginDto } from './dto/login.dto';
import { UserRole } from '../database/models/enums';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User) private userModel: typeof User,
    private jwtService: JwtService,
  ) {}

  private async buildSession(user: User) {
    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      role: user.role,
    });
    const userJson = user.toJSON();
    delete userJson.password;
    return { accessToken, user: userJson };
  }

  async login(dto: LoginDto) {
    const user = await this.userModel.findOne({
      where: { email: dto.email.toLowerCase().trim() },
    });
    if (
      !user ||
      !user.isActive ||
      !(await bcrypt.compare(dto.password, user.password))
    ) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.buildSession(user);
  }

  async registerPublicUser(dto: RegisterDto) {
    const email = dto.email.toLowerCase().trim();
    const mobile = dto.mobile.trim();

    if (await this.userModel.findOne({ where: { email } })) {
      throw new ConflictException('Email is already registered');
    }
    if (await this.userModel.findOne({ where: { mobile } })) {
      throw new ConflictException('Mobile number is already registered');
    }

    const user = await this.userModel.create({
      name: dto.name.trim(),
      email,
      mobile,
      password: await bcrypt.hash(dto.password, 12),
      role: UserRole.PUBLIC,
    });
    return this.buildSession(user);
  }
}
