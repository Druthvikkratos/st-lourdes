import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { UserRole } from '../../database/models/enums';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @IsNotEmpty()
  mobile: string;

  @IsEnum(UserRole)
  role: UserRole;

  // Employee fields
  @IsString()
  @IsOptional()
  employeeId?: string;

  @IsString()
  @IsOptional()
  department?: string;

  // Driver fields
  @IsString()
  @IsOptional()
  licenseNo?: string;
}