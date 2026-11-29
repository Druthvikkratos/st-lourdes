import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { User } from '../../database/models/user.model';
import { UserRole } from '../../database/models/enums';
import { CreateUserDto } from '../dto/create-user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User) private userModel: typeof User) {}

  findAll(role?: UserRole) {
    return this.userModel.findAll({
      where: role ? { role } : undefined,
      attributes: { exclude: ['password'] },
      order: [['createdAt', 'DESC']],
    });
  }

  async create(dto: CreateUserDto) {
    const email = dto.email.toLowerCase().trim();
    const existingEmail = await this.userModel.findOne({ where: { email } });
    if (existingEmail) {
      throw new ConflictException('Email is already registered');
    }
    const existingMobile = await this.userModel.findOne({
      where: { mobile: dto.mobile.trim() },
    });
    if (existingMobile)
      throw new ConflictException('Mobile number is already registered');
    if (dto.role === UserRole.EMPLOYEE && !dto.employeeId) {
      throw new BadRequestException(
        'Employee ID is required for Employee role',
      );
    }
    if (dto.role === UserRole.DRIVER && !dto.licenseNo) {
      throw new BadRequestException(
        'Driver License Number is required for Driver role',
      );
    }
    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const user = await this.userModel.create({
      name: dto.name.trim(),
      email,
      password: hashedPassword,
      mobile: dto.mobile.trim(),
      role: dto.role,
      employeeId:
        dto.role === UserRole.EMPLOYEE ? dto.employeeId?.trim() : null,
      department:
        dto.role === UserRole.EMPLOYEE
          ? dto.department?.trim() || 'General'
          : null,
      licenseNo:
        dto.role === UserRole.DRIVER
          ? dto.licenseNo?.toUpperCase().trim()
          : null,
      isOnDuty: dto.role === UserRole.DRIVER,
    });

    const json = user.toJSON()
    delete json.password
    return json
  }

  async toggleActive(id: string){
    const user = await this.userModel.findByPk(id)
    if(!user) throw new NotFoundException("User not found")
    user.isActive = !user.isActive
    await user.save()
    const json = user.toJSON()
    delete json.password;
    return json;
  }

  async toggleDuty(id: string) {
    const user = await this.userModel.findByPk(id);
    if (!user || user.role !== UserRole.DRIVER) {
      throw new NotFoundException('Driver not found');
    }
    user.isOnDuty = !user.isOnDuty;
    await user.save();
    const json = user.toJSON();
    delete json.password;
    return json;
  }
}
