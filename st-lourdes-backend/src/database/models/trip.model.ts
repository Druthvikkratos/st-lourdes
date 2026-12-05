import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { User } from './user.model';
import { ServiceType } from './service-type.model';
import { VehicleCategory } from './vehicle-category.model';
import { Vehicle } from './vehicle.model';
import { AcType, BookingCategory, CancellationType, DailyShiftType, OutstationTripType, TripStatus } from './enums';
import { RentalPackage } from './rental-package.model';

@Table({ tableName: 'trips', timestamps: true })
export class Trip extends Model {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string;

  @Column({ type: DataType.STRING, allowNull: false, unique: true })
  tripCode: string;

  @ForeignKey(() => User)
  @Column({ type: DataType.UUID, allowNull: false })
  employeeId: string;

  @BelongsTo(() => User, 'employeeId')
  employee: User;

  @Column({ type: DataType.ENUM(...Object.values(BookingCategory)), defaultValue: BookingCategory.CORPORATE })
  bookingCategory: BookingCategory;

  @ForeignKey(() => ServiceType)
  @Column({ type: DataType.UUID, allowNull: false })
  serviceTypeId: string;

  @BelongsTo(() => ServiceType)
  serviceType: ServiceType;

  @ForeignKey(() => VehicleCategory)
  @Column({ type: DataType.UUID, allowNull: false })
  requestedCategoryId: string;

  @BelongsTo(() => VehicleCategory)
  requestedCategory: VehicleCategory;

  @Column({ type: DataType.ENUM(...Object.values(AcType)), defaultValue: AcType.AC })
  requestedAcType: AcType;

  @Column({ type: DataType.INTEGER, allowNull: false })
  passengerCount: number;

  @Column({ type: DataType.DATEONLY, allowNull: false })
  journeyDate: string;

  @Column({ type: DataType.DATE, allowNull: false })
  pickupTime: Date;

  @Column({ type: DataType.DATE, allowNull: false })
  estimatedEndTime: Date;

  @Column({ type: DataType.STRING, allowNull: false })
  pickupAddress: string;

  @Column({ type: DataType.FLOAT, allowNull: true })
  pickupLat: number | null;

  @Column({ type: DataType.FLOAT, allowNull: true })
  pickupLng: number | null;

  @Column({ type: DataType.STRING, allowNull: false })
  dropAddress: string;

  @Column({ type: DataType.FLOAT, allowNull: true })
  dropLat: number | null;

  @Column({ type: DataType.FLOAT, allowNull: true })
  dropLng: number | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

  // --- SERVICE-SPECIFIC FIELDS (UPGRADE B) ---
  @ForeignKey(() => RentalPackage)
  @Column({ type: DataType.UUID, allowNull: true })
  rentalPackageId: string | null;

  @BelongsTo(() => RentalPackage)
  rentalPackage: RentalPackage | null;

  @Column({ type: DataType.STRING, allowNull: true })
  flightNumber: string | null;

  @Column({ type: DataType.ENUM(...Object.values(OutstationTripType)), allowNull: true })
  outstationType: OutstationTripType | null;

  @Column({ type: DataType.DATEONLY, allowNull: true })
  returnDate: string | null;

  @Column({ type: DataType.STRING, allowNull: true })
  subscriptionGroupId: string | null;

  @Column({ type: DataType.ENUM(...Object.values(DailyShiftType)), allowNull: true })
  dailyShiftType: DailyShiftType | null;

  // --- DISTANCE, FARE ESTIMATION & BILLING ---
  @Column({ type: DataType.FLOAT, defaultValue: 0 })
  estimatedDistanceKm: number;

  @Column({ type: DataType.FLOAT, defaultValue: 0 })
  estimatedFare: number;

  @Column({ type: DataType.FLOAT, defaultValue: 0 })
  airportTollCharge: number;

  @Column({ type: DataType.FLOAT, defaultValue: 0 })
  driverBataTotal: number;

  @Column({ type: DataType.FLOAT, allowNull: true })
  startOdometer: number | null;

  @Column({ type: DataType.FLOAT, allowNull: true })
  endOdometer: number | null;

  @Column({ type: DataType.FLOAT, defaultValue: 0 })
  actualDistanceKm: number;

  @Column({ type: DataType.FLOAT, defaultValue: 0 })
  tollAndParkingCharges: number;

  @Column({ type: DataType.FLOAT, defaultValue: 0 })
  gstAmount: number;

  @Column({ type: DataType.FLOAT, defaultValue: 0 })
  finalTotalAmount: number;

  // Admin Assignment
  @ForeignKey(() => Vehicle)
  @Column({ type: DataType.UUID, allowNull: true })
  vehicleId: string | null;

  @BelongsTo(() => Vehicle)
  vehicle: Vehicle | null;

  @ForeignKey(() => User)
  @Column({ type: DataType.UUID, allowNull: true })
  driverId: string | null;

  @BelongsTo(() => User, 'driverId')
  driver: User | null;

  @Column({ type: DataType.DATE, allowNull: true })
  assignedAt: Date | null;

  // OTP & Lifecycle Timestamps
  @Column({ type: DataType.STRING(4), allowNull: true })
  startOtp: string | null;

  @Column({ type: DataType.ENUM(...Object.values(TripStatus)), defaultValue: TripStatus.PENDING })
  status: TripStatus;

  @Column({ type: DataType.DATE, allowNull: true })
  driverArrivedAt: Date | null;

  @Column({ type: DataType.DATE, allowNull: true })
  tripStartedAt: Date | null;

  @Column({ type: DataType.DATE, allowNull: true })
  tripCompletedAt: Date | null;

  // Waiting & Cancellation
  @Column({ type: DataType.INTEGER, defaultValue: 0 })
  waitingMinutes: number;

  @Column({ type: DataType.FLOAT, defaultValue: 0 })
  waitingCharges: number;

  @Column({ type: DataType.DATE, allowNull: true })
  cancelledAt: Date | null;

  @Column({ type: DataType.STRING, allowNull: true })
  cancellationReason: string | null;

  @Column({ type: DataType.ENUM(...Object.values(CancellationType)), allowNull: true })
  cancellationType: CancellationType | null;

  @Column({ type: DataType.INTEGER, allowNull: true })
  rating: number | null;

  @Column({ type: DataType.STRING, allowNull: true })
  feedback: string | null;
}