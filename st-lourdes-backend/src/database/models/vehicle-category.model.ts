import { Table, Column, Model, DataType, HasMany } from 'sequelize-typescript';
import { Vehicle } from './vehicle.model';
import { Trip } from './trip.model';

@Table({ tableName: 'vehicle_categories', timestamps: true })
export class VehicleCategory extends Model {
  @Column({
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
    primaryKey: true,
  })
  declare id: string;

  @Column({ type: DataType.STRING, allowNull: false, unique: true })
  name: string; // e.g., "Hatchback 4+1", "SUV XL 6+1"

  @Column({ type: DataType.INTEGER, allowNull: false })
  seatCapacity: number; // Passenger capacity excluding driver

  @Column({ type: DataType.FLOAT, defaultValue: 4 })
  baseIncludedKm: number;

  @Column({ type: DataType.FLOAT, defaultValue: 200 })
  acBaseFare: number;

  @Column({ type: DataType.FLOAT, defaultValue: 16 })
  acRatePerKm: number;

  @Column({ type: DataType.FLOAT, defaultValue: 160 })
  nonAcBaseFare: number;

  @Column({ type: DataType.FLOAT, defaultValue: 13 })
  nonAcRatePerKm: number;

  @Column({ type: DataType.INTEGER, defaultValue: 250 })
  outstationMinKmPerDay: number;

  @Column({ type: DataType.FLOAT, defaultValue: 400 })
  driverBataPerDay: number;

  @Column({ type: DataType.FLOAT, defaultValue: 250 })
  airportTollFee: number;

  @Column({ type: DataType.FLOAT, defaultValue: 150 })
  nightAllowance: number;

  @Column({ type: DataType.FLOAT, defaultValue: 15 })
  baseRatePerKm: number;

  @Column({ type: DataType.FLOAT, defaultValue: 2 })
  waitingChargePerMin: number;

  @Column({ type: DataType.INTEGER, defaultValue: 15 })
  freeWaitingMins: number;

  @HasMany(() => Vehicle)
  vehicles: Vehicle[];

  @HasMany(() => Trip)
  trips: Trip[];
}
