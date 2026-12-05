import { Table, Column, Model, DataType, HasMany } from 'sequelize-typescript';
import { UserRole } from './enums';
import { Trip } from './trip.model';

@Table({ tableName: 'users', timestamps: true })
export class User extends Model {
  @Column({
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
    primaryKey: true,
  })
  declare id: string;

  @Column({ type: DataType.STRING, allowNull: false })
  name: string;

  @Column({ type: DataType.STRING, allowNull: false, unique: true })
  email: string;

  @Column({ type: DataType.STRING, allowNull: false })
  password: string;

  @Column({ type: DataType.STRING, allowNull: false, unique: true })
  mobile: string;

  @Column({
    type: DataType.ENUM(...Object.values(UserRole)),
    defaultValue: UserRole.EMPLOYEE,
  })
  role: UserRole;

  @Column({ type: DataType.BOOLEAN, defaultValue: true })
  isActive: boolean;

  @Column({ type: DataType.STRING, allowNull: true })
  profilePhotoUrl: string | null;

  // Employee fields
  @Column({ type: DataType.STRING, allowNull: true, unique: true })
  employeeId: string | null;

  @Column({ type: DataType.STRING, allowNull: true })
  companyName: string | null;

  @Column({ type: DataType.STRING, allowNull: true })
  department: string | null;

  @Column({ type: DataType.STRING, allowNull: true })
  officeIdPhotoUrl: string | null;

  // Driver fields
  @Column({ type: DataType.STRING, allowNull: true, unique: true })
  licenseNo: string | null;

  @Column({ type: DataType.BOOLEAN, defaultValue: false })
  isOnDuty: boolean;

  @HasMany(() => Trip, 'employeeId')
  employeeTrips: Trip[];

  @HasMany(() => Trip, 'driverId')
  driverTrips: Trip[];
}
