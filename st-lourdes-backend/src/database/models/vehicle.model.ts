import { Table, Column, Model, DataType, ForeignKey, BelongsTo, HasMany } from 'sequelize-typescript';
import { VehicleCategory } from './vehicle-category.model';
import { AcType } from './enums';
import { Trip } from './trip.model';


@Table({ tableName: 'vehicles', timestamps: true })
export class Vehicle extends Model {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string;

  @Column({ type: DataType.STRING, allowNull: false })
  vehicleName: string;

  @Column({ type: DataType.STRING, allowNull: false, unique: true })
  vehicleNo: string;

  @Column({ type: DataType.ENUM(...Object.values(AcType)), defaultValue: AcType.AC })
  acType: AcType;

  @ForeignKey(() => VehicleCategory)
  @Column({ type: DataType.UUID, allowNull: false })
  categoryId: string;

  @BelongsTo(() => VehicleCategory)
  category: VehicleCategory;

  @Column({ type: DataType.BOOLEAN, defaultValue: true })
  isAvailable: boolean;

  @HasMany(() => Trip)
  trips: Trip[];
}