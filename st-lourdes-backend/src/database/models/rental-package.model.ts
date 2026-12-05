import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { VehicleCategory } from './vehicle-category.model';

@Table({ tableName: 'rental_packages', timestamps: true })
export class RentalPackage extends Model {
  @Column({
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
    primaryKey: true,
  })
  id: string;

  @Column({ type: DataType.STRING, allowNull: false })
  name: string; // e.g., "4 Hrs / 40 Km", "8 Hrs / 80 Km", "12 Hrs / 120 Km"

  @Column({ type: DataType.INTEGER, allowNull: false })
  includedHours: number;

  @Column({ type: DataType.INTEGER, allowNull: false })
  includedKm: number;

  @ForeignKey(() => VehicleCategory)
  @Column({ type: DataType.UUID, allowNull: false })
  categoryId: string;

  @BelongsTo(() => VehicleCategory)
  category: VehicleCategory;

  @Column({ type: DataType.FLOAT, allowNull: false })
  acPackagePrice: number;

  @Column({ type: DataType.FLOAT, allowNull: false })
  nonAcPackagePrice: number;

  @Column({ type: DataType.FLOAT, defaultValue: 150 })
  extraHourRate: number;

  @Column({ type: DataType.FLOAT, defaultValue: 15 })
  extraKmRate: number;

  @Column({ type: DataType.BOOLEAN, defaultValue: true })
  isActive: boolean;
}
