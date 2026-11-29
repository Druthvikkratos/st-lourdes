import { Table, Column, Model, DataType, HasMany } from 'sequelize-typescript';
import { Trip } from './trip.model';

@Table({ tableName: 'service_types', timestamps: true })
export class ServiceType extends Model {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string;

  @Column({ type: DataType.STRING, allowNull: false, unique: true })
  name: string;

  @Column({ type: DataType.STRING, allowNull: false, unique: true })
  code: string;

  @Column({ type: DataType.BOOLEAN, defaultValue: true })
  isActive: boolean;

  @HasMany(() => Trip)
  trips: Trip[];
}