import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/sequelize';
import { User } from '../database/models/user.model';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    @InjectModel(User) private userModel: typeof User,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET') || 'st_lourdes_secret',
    });
  }

  async validate(payload: { sub: string }) {
    const user = await this.userModel.findByPk(payload.sub, {
      attributes: { exclude: ['password'] },
    });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Account inactive or not found');
    }
    return user.toJSON();
  }
}