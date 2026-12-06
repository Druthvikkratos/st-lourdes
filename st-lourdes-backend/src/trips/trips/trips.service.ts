import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { ServiceType } from '../../database/models/service-type.model';
import { Trip } from '../../database/models/trip.model';
import { VehicleCategory } from '../../database/models/vehicle-category.model';
import {
  AcType,
  BookingCategory,
  CancellationType,
  DailyShiftType,
  OutstationTripType,
  TripStatus,
  UserRole,
} from '../../database/models/enums';
import { CreateTripDto } from '../dto/create-trip.dto';
import { Vehicle } from '../../database/models/vehicle.model';
import { User } from '../../database/models/user.model';
import { Op } from 'sequelize';
import { CancelTripDto } from '../dto/cancel-trip.dto';
import { AssignTripDto } from '../dto/assign-trip.dto';
import { RentalPackage } from '../../database/models/rental-package.model';
import { RateTripDto } from '../dto/rate-trip.dto';
import { CompleteTripDto } from '../dto/complete-trip.dto';

@Injectable()
export class TripsService {
  private readonly MONTHLY_FREE_CANCEL_LIMIT = 3;
  private readonly ACTIVE_TRIP_STATUSES = [
    TripStatus.ASSIGNED,
    TripStatus.DRIVER_ARRIVED,
    TripStatus.IN_PROGRESS,
  ];

  constructor(
    @InjectModel(Trip) private tripModel: typeof Trip,
    @InjectModel(VehicleCategory) private categoryModel: typeof VehicleCategory,
    @InjectModel(ServiceType) private serviceModel: typeof ServiceType,
    @InjectModel(Vehicle) private vehicleModel: typeof Vehicle,
    @InjectModel(User) private userModel: typeof User,
    @InjectModel(RentalPackage) private rentalModel: typeof RentalPackage,
  ) {}

  private computeFareEstimate(params: {
    serviceCode: string;
    category: VehicleCategory;
    acType: AcType;
    distanceKm: number;
    rentalPkg?: RentalPackage | null;
    outstationType?: OutstationTripType;
    journeyDate: string;
    returnDate?: string;
    pickupHour: number;
  }) {
    const {
      serviceCode,
      category,
      acType,
      distanceKm,
      rentalPkg,
      outstationType,
      journeyDate,
      returnDate,
      pickupHour,
    } = params;

    const isAc = acType === AcType.AC;
    const baseFare = isAc ? category.acBaseFare : category.nonAcBaseFare;
    const perKmRate = isAc ? category.acRatePerKm : category.nonAcRatePerKm;
    const isNight = pickupHour >= 22 || pickupHour < 6;
    const nightFee = isNight ? category.nightAllowance : 0;

    if (serviceCode === 'INTRACITY_ROUND' && rentalPkg) {
      const pkgBase = isAc
        ? rentalPkg.acPackagePrice
        : rentalPkg.nonAcPackagePrice;
      const subtotal = pkgBase + nightFee;
      const gst = Number((subtotal * 0.05).toFixed(2));
      return {
        billableKm: rentalPkg.includedKm,
        airportToll: 0,
        driverBata: 0,
        estimatedFare: Number((subtotal + gst).toFixed(2)),
        durationHours: rentalPkg.includedHours,
      };
    }
    if (serviceCode === 'AIRPORT_BUSINESS') {
      const extraKm = Math.max(0, distanceKm - category.baseIncludedKm);
      const airportToll = category.airportTollFee || 250;
      const subtotal = baseFare + extraKm * perKmRate + airportToll + nightFee;
      const gst = Number((subtotal * 0.05).toFixed(2));
      return {
        billableKm: Math.max(distanceKm, category.baseIncludedKm),
        airportToll,
        driverBata: 0,
        estimatedFare: Number((subtotal + gst).toFixed(2)),
        durationHours: 2,
      };
    }
    if (serviceCode === 'OUTSTATION') {
      let days = 1;
      if (outstationType === OutstationTripType.ROUND_TRIP && returnDate) {
        const d1 = new Date(journeyDate).getTime();
        const d2 = new Date(returnDate).getTime();
        days = Math.max(1, Math.round((d2 - d1) / (24 * 60 * 60 * 1000)) + 1);
      }
      const effectiveTripKm =
        outstationType === OutstationTripType.ROUND_TRIP
          ? distanceKm * 2
          : distanceKm;
      const minGuaranteedKm = days * (category.outstationMinKmPerDay || 250);
      const billableKm = Math.max(effectiveTripKm, minGuaranteedKm);
      const driverBata = days * (category.driverBataPerDay || 400);
      const subtotal = billableKm * perKmRate + driverBata;
      const gst = Number((subtotal * 0.05).toFixed(2));
      return {
        billableKm,
        airportToll: 0,
        driverBata,
        estimatedFare: Number((subtotal + gst).toFixed(2)),
        durationHours: days * 12,
      };
    }
    const extraKm = Math.max(0, distanceKm - category.baseIncludedKm);
    const subtotal = baseFare + extraKm * perKmRate + nightFee;
    const gst = Number((subtotal * 0.05).toFixed(2));
    return {
      billableKm: Math.max(distanceKm, category.baseIncludedKm),
      airportToll: 0,
      driverBata: 0,
      estimatedFare: Number((subtotal + gst).toFixed(2)),
      durationHours: 2,
    };
  }

  async createBooking(
    user: { id: string; role: UserRole },
    dto: CreateTripDto,
  ) {
    const employeeId = user.id;
    const isPublic = user.role === UserRole.PUBLIC;

    if (isPublic) dto.bookingCategory = BookingCategory.PERSONAL;

    const category = await this.categoryModel.findByPk(dto.requestedCategoryId);
    if (!category)
      throw new NotFoundException('Selected vehicle category not found');

    if (dto.passengerCount > category.seatCapacity) {
      throw new BadRequestException(
        `Selected vehicle (${category.name}) only allows up to ${category.seatCapacity} passengers.`,
      );
    }

    const service = await this.serviceModel.findByPk(dto.serviceTypeId);
    if (!service || !service.isActive) {
      throw new BadRequestException('Selected travel service is unavailable');
    }

    if (isPublic && service.code === 'CORPORATE_DAILY') {
      throw new BadRequestException(
        'Corporate daily packages are for registered corporate employees',
      );
    }

    let rentalPkg: RentalPackage | null = null;
    if (service.code === 'INTRACITY_ROUND') {
      if (!dto.rentalPackageId) {
        throw new BadRequestException(
          'Please select an Hourly / Km Package for Intracity Round Trip',
        );
      }
      rentalPkg = await this.rentalModel.findByPk(dto.rentalPackageId);
      if (!rentalPkg)
        throw new NotFoundException('Selected rental package not found');
    }

    const firstPickup = new Date(dto.pickupTime);
    if (isNaN(firstPickup.getTime())) {
      throw new BadRequestException('Invalid pickup date/time');
    }
    if (firstPickup.getTime() < Date.now() - 5 * 60 * 1000) {
      throw new BadRequestException('Pickup time cannot be in the past');
    }

    const distanceKm =
      dto.estimatedDistanceKm && dto.estimatedDistanceKm > 0
        ? dto.estimatedDistanceKm
        : 12;

    if (service.code === 'CORPORATE_DAILY' && dto.subscriptionEndDate) {
      return this.createCorporateDailySubscription(
        employeeId,
        dto,
        category,
        service,
        distanceKm,
      );
    }

    const fareInfo = this.computeFareEstimate({
      serviceCode: service.code,
      category,
      acType: dto.requestedAcType,
      distanceKm,
      rentalPkg,
      outstationType: dto.outstationType,
      journeyDate: dto.journeyDate,
      returnDate: dto.returnDate,
      pickupHour: firstPickup.getHours(),
    });

    const durationHours = dto.estimatedDurationHours || fareInfo.durationHours;
    const estimatedEndTime = new Date(
      firstPickup.getTime() + durationHours * 60 * 60 * 1000,
    );
    const tripCode = await this.generateTripCode(dto.journeyDate);

    const created = await this.tripModel.create({
      tripCode,
      employeeId,
      bookingCategory: dto.bookingCategory,
      serviceTypeId: dto.serviceTypeId,
      requestedCategoryId: dto.requestedCategoryId,
      requestedAcType: dto.requestedAcType,
      passengerCount: dto.passengerCount,
      journeyDate: dto.journeyDate,
      pickupTime: firstPickup,
      estimatedEndTime,
      pickupAddress: dto.pickupAddress.trim(),
      pickupLat: dto.pickupLat ?? null,
      pickupLng: dto.pickupLng ?? null,
      dropAddress: dto.dropAddress.trim(),
      dropLat: dto.dropLat ?? null,
      dropLng: dto.dropLng ?? null,
      remarks: dto.remarks?.trim() || null,
      rentalPackageId: rentalPkg?.id || null,
      flightNumber: dto.flightNumber?.toUpperCase().trim() || null,
      outstationType:
        service.code === 'OUTSTATION'
          ? dto.outstationType || OutstationTripType.ROUND_TRIP
          : null,
      returnDate:
        service.code === 'OUTSTATION'
          ? dto.returnDate || dto.journeyDate
          : null,
      estimatedDistanceKm: fareInfo.billableKm,
      airportTollCharge: fareInfo.airportToll,
      driverBataTotal: fareInfo.driverBata,
      estimatedFare: fareInfo.estimatedFare,
      status: TripStatus.PENDING,
    });

    return this.findTripById(created.id);
  }

  private async createCorporateDailySubscription(
    employeeId: string,
    dto: CreateTripDto,
    category: VehicleCategory,
    service: ServiceType,
    distanceKm: number,
  ) {
    const start = new Date(`${dto.journeyDate}T00:00:00`);
    const end = new Date(`${dto.subscriptionEndDate}T23:59:59`);
    if (end.getTime() < start.getTime()) {
      throw new BadRequestException(
        'Subscription end date cannot be before start date',
      );
    }
    const diffDays =
      Math.round((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) + 1;
    if (diffDays > 35) {
      throw new BadRequestException(
        'Monthly Corporate Daily Package supports up to 35 days per subscription',
      );
    }
    const skipDays = dto.skipWeekdays ?? [0, 6]; // Default skip Sunday (0) & Saturday (6)
    const shiftType = dto.dailyShiftType || DailyShiftType.PICKUP_ONLY;
    const subscriptionGroupId = `SUB-${Date.now().toString().slice(-6)}`;
    const pickupBaseDate = new Date(dto.pickupTime);
    const loginHours = pickupBaseDate.getHours();
    const loginMins = pickupBaseDate.getMinutes();
    const createdTrips: Trip[] = [];
    const cursor = new Date(start);

    while (cursor <= end) {
      if (!skipDays.includes(cursor.getDay())) {
        const dateStr = cursor.toISOString().split('T')[0];
        if (
          shiftType === DailyShiftType.PICKUP_ONLY ||
          shiftType === DailyShiftType.BOTH_WAYS
        ) {
          const morningPickup = new Date(cursor);
          morningPickup.setHours(loginHours, loginMins, 0, 0);
          if (morningPickup.getTime() >= Date.now() - 5 * 60 * 1000) {
            const fare = this.computeFareEstimate({
              serviceCode: 'INTRACITY_DROP',
              category,
              acType: dto.requestedAcType,
              distanceKm,
              journeyDate: dateStr,
              pickupHour: loginHours,
            });
            const tripCode = await this.generateTripCode(dateStr);
            const t = await this.tripModel.create({
              tripCode,
              employeeId,
              bookingCategory: dto.bookingCategory,
              serviceTypeId: service.id,
              requestedCategoryId: category.id,
              requestedAcType: dto.requestedAcType,
              passengerCount: dto.passengerCount,
              journeyDate: dateStr,
              pickupTime: morningPickup,
              estimatedEndTime: new Date(
                morningPickup.getTime() + 2 * 60 * 60 * 1000,
              ),
              pickupAddress: dto.pickupAddress.trim(),
              pickupLat: dto.pickupLat ?? null,
              pickupLng: dto.pickupLng ?? null,
              dropAddress: dto.dropAddress.trim(),
              dropLat: dto.dropLat ?? null,
              dropLng: dto.dropLng ?? null,
              remarks:
                `[Monthly Roster ${subscriptionGroupId} - Login] ${dto.remarks || ''}`.trim(),
              subscriptionGroupId,
              dailyShiftType: shiftType,
              estimatedDistanceKm: fare.billableKm,
              estimatedFare: fare.estimatedFare,
              status: TripStatus.PENDING,
            });
            createdTrips.push(t);
          }
        }
        if (
          shiftType === DailyShiftType.DROP_ONLY ||
          shiftType === DailyShiftType.BOTH_WAYS
        ) {
          const [retH, retM] = (dto.returnPickupTimeOnly || '18:30')
            .split(':')
            .map(Number);
          const eveningPickup = new Date(cursor);
          eveningPickup.setHours(retH || 18, retM || 30, 0, 0);
          if (eveningPickup.getTime() >= Date.now() - 5 * 60 * 1000) {
            const fare = this.computeFareEstimate({
              serviceCode: 'INTRACITY_DROP',
              category,
              acType: dto.requestedAcType,
              distanceKm,
              journeyDate: dateStr,
              pickupHour: retH || 18,
            });
            const tripCode = await this.generateTripCode(dateStr);
            const isBoth = shiftType === DailyShiftType.BOTH_WAYS;
            const t = await this.tripModel.create({
              tripCode,
              employeeId,
              bookingCategory: dto.bookingCategory,
              serviceTypeId: service.id,
              requestedCategoryId: category.id,
              requestedAcType: dto.requestedAcType,
              passengerCount: dto.passengerCount,
              journeyDate: dateStr,
              pickupTime: eveningPickup,
              estimatedEndTime: new Date(
                eveningPickup.getTime() + 2 * 60 * 60 * 1000,
              ),
              pickupAddress: isBoth
                ? dto.dropAddress.trim()
                : dto.pickupAddress.trim(),
              pickupLat: isBoth
                ? (dto.dropLat ?? null)
                : (dto.pickupLat ?? null),
              pickupLng: isBoth
                ? (dto.dropLng ?? null)
                : (dto.pickupLng ?? null),
              dropAddress: isBoth
                ? dto.pickupAddress.trim()
                : dto.dropAddress.trim(),
              dropLat: isBoth ? (dto.pickupLat ?? null) : (dto.dropLat ?? null),
              dropLng: isBoth ? (dto.pickupLng ?? null) : (dto.dropLng ?? null),
              remarks:
                `[Monthly Roster ${subscriptionGroupId} - Logout] ${dto.remarks || ''}`.trim(),
              subscriptionGroupId,
              dailyShiftType: shiftType,
              estimatedDistanceKm: fare.billableKm,
              estimatedFare: fare.estimatedFare,
              status: TripStatus.PENDING,
            });
            createdTrips.push(t);
          }
        }
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    if (createdTrips.length === 0) {
      throw new BadRequestException(
        'No valid working days found in the selected date range',
      );
    }
    return this.findTripById(createdTrips[0].id);
  }

  async getEmployeeTrips(employeeId: string) {
    return this.tripModel.findAll({
      where: { employeeId },
      include: [
        { model: ServiceType },
        { model: VehicleCategory },
        { model: Vehicle, include: [VehicleCategory] },
        {
          model: User,
          as: 'driver',
          attributes: ['id', 'name', 'mobile', 'licenseNo'],
        },
      ],
      order: [['pickupTime', 'DESC']],
    });
  }

  async getEmployeeCancellationStats(employeeId: string) {
    const now = new Date();
    const startOfMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      1,
      0,
      0,
      0,
      0,
    );
    const endOfMonth = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
      23,
      59,
      59,
      999,
    );

    const cancelledThisMonth = await this.tripModel.findAll({
      where: {
        employeeId,
        status: TripStatus.CANCELLED,
        cancelledAt: { [Op.between]: [startOfMonth, endOfMonth] },
      },
      order: [['cancelledAt', 'DESC']],
    });

    const freeUsed = cancelledThisMonth.filter(
      (t) => t.cancellationType === CancellationType.FREE,
    ).length;
    const chargeableCount = cancelledThisMonth.filter(
      (t) => t.cancellationType === CancellationType.CHARGEABLE,
    ).length;

    return {
      monthlyFreeLimit: this.MONTHLY_FREE_CANCEL_LIMIT,
      freeUsed,
      freeRemaining: Math.max(0, this.MONTHLY_FREE_CANCEL_LIMIT - freeUsed),
      chargeableCount,
      totalCancelledThisMonth: cancelledThisMonth.length,
    };
  }

  async cancelEmployeeTrip(
    tripId: string,
    employeeId: string,
    dto: CancelTripDto,
  ) {
    const trip = await this.tripModel.findByPk(tripId);
    if (!trip) throw new NotFoundException('Trip not found');
    if (trip.employeeId !== employeeId) {
      throw new ForbiddenException('You can only cancel your own bookings');
    }

    if (![TripStatus.PENDING, TripStatus.ASSIGNED].includes(trip.status)) {
      throw new BadRequestException(
        `Cannot cancel a trip that is already ${trip.status}`,
      );
    }

    const now = new Date();
    const msBeforePickup = new Date(trip.pickupTime).getTime() - now.getTime();
    const oneHourMs = 60 * 60 * 1000;
    const isAtLeastOneHourBefore = msBeforePickup >= oneHourMs;

    const stats = await this.getEmployeeCancellationStats(employeeId);
    const hasFreeQuotaLeft = stats.freeRemaining > 0;

    // Rule: Monthly 3 times free cancellation before 1 hour of trip; otherwise chargeable
    const cancellationType =
      isAtLeastOneHourBefore && hasFreeQuotaLeft
        ? CancellationType.FREE
        : CancellationType.CHARGEABLE;

    trip.status = TripStatus.CANCELLED;
    trip.cancelledAt = now;
    trip.cancellationReason = dto.cancellationReason.trim();
    trip.cancellationType = cancellationType;
    await trip.save();

    return {
      trip: await this.findTripById(trip.id),
      cancellationType,
      policyNote:
        cancellationType === CancellationType.FREE
          ? 'Cancelled under your monthly free quota (>= 1 hour prior to pickup).'
          : !isAtLeastOneHourBefore
            ? 'Marked CHARGEABLE: Cancelled less than 1 hour before scheduled pickup.'
            : 'Marked CHARGEABLE: Monthly limit of 3 free cancellations already reached.',
    };
  }

  async getAllTripsForAdmin(status?: TripStatus) {
    return this.tripModel.findAll({
      where: status ? { status } : undefined,
      include: [
        {
          model: User,
          as: 'employee',
          attributes: [
            'id',
            'name',
            'email',
            'mobile',
            'employeeId',
            'department',
          ],
        },
        { model: ServiceType },
        { model: VehicleCategory },
        { model: Vehicle, include: [VehicleCategory] },
        {
          model: User,
          as: 'driver',
          attributes: ['id', 'name', 'mobile', 'licenseNo', 'isOnDuty'],
        },
      ],
      order: [['pickupTime', 'ASC']],
    });
  }

  async getAvailableResourcesForTrip(tripId: string) {
    const trip = await this.findTripById(tripId);

    // Find overlapping active trips
    const overlappingTrips = await this.tripModel.findAll({
      where: {
        id: { [Op.ne]: trip.id },
        status: { [Op.in]: this.ACTIVE_TRIP_STATUSES },
        pickupTime: { [Op.lt]: trip.estimatedEndTime },
        estimatedEndTime: { [Op.gt]: trip.pickupTime },
      },
      attributes: ['vehicleId', 'driverId'],
    });

    const busyVehicleIds = overlappingTrips
      .map((t) => t.vehicleId)
      .filter(Boolean) as string[];
    const busyDriverIds = overlappingTrips
      .map((t) => t.driverId)
      .filter(Boolean) as string[];

    // Filter vehicles: available, matching AC/Non-AC, enough seats, and not busy in time window
    const allAvailableVehicles = await this.vehicleModel.findAll({
      where: {
        isAvailable: true,
        acType: trip.requestedAcType,
        ...(busyVehicleIds.length > 0
          ? { id: { [Op.notIn]: busyVehicleIds } }
          : {}),
      },
      include: [
        {
          model: VehicleCategory,
          where: { seatCapacity: { [Op.gte]: trip.passengerCount } },
        },
      ],
      order: [['vehicleName', 'ASC']],
    });

    // Prioritize exact requested category first, then larger upgrades
    const sortedVehicles = allAvailableVehicles.sort((a, b) => {
      const aExact = a.categoryId === trip.requestedCategoryId ? 0 : 1;
      const bExact = b.categoryId === trip.requestedCategoryId ? 0 : 1;
      return (
        aExact - bExact ||
        (a.category?.seatCapacity || 0) - (b.category?.seatCapacity || 0)
      );
    });

    // Filter drivers: active, on duty, and not busy in time window
    const availableDrivers = await this.userModel.findAll({
      where: {
        role: UserRole.DRIVER,
        isActive: true,
        isOnDuty: true,
        ...(busyDriverIds.length > 0
          ? { id: { [Op.notIn]: busyDriverIds } }
          : {}),
      },
      attributes: ['id', 'name', 'mobile', 'licenseNo', 'isOnDuty'],
      order: [['name', 'ASC']],
    });

    return {
      tripId: trip.id,
      vehicles: sortedVehicles,
      drivers: availableDrivers,
    };
  }

  async assignTrip(tripId: string, dto: AssignTripDto) {
    const trip = await this.findTripById(tripId);
    if (![TripStatus.PENDING, TripStatus.ASSIGNED].includes(trip.status)) {
      throw new BadRequestException(
        `Cannot assign resources to a trip in ${trip.status} status`,
      );
    }

    const vehicle = await this.vehicleModel.findByPk(dto.vehicleId, {
      include: [VehicleCategory],
    });
    if (!vehicle || !vehicle.isAvailable) {
      throw new BadRequestException('Selected vehicle is not available');
    }
    if (vehicle.category.seatCapacity < trip.passengerCount) {
      throw new BadRequestException(
        `Selected vehicle only holds ${vehicle.category.seatCapacity} passengers, but ${trip.passengerCount} were booked.`,
      );
    }

    const driver = await this.userModel.findByPk(dto.driverId);
    if (
      !driver ||
      driver.role !== UserRole.DRIVER ||
      !driver.isActive ||
      !driver.isOnDuty
    ) {
      throw new BadRequestException('Selected driver is inactive or off duty');
    }

    // Re-check double booking right before saving
    const conflict = await this.tripModel.findOne({
      where: {
        id: { [Op.ne]: trip.id },
        status: { [Op.in]: this.ACTIVE_TRIP_STATUSES },
        pickupTime: { [Op.lt]: trip.estimatedEndTime },
        estimatedEndTime: { [Op.gt]: trip.pickupTime },
        [Op.or]: [{ vehicleId: dto.vehicleId }, { driverId: dto.driverId }],
      },
    });

    if (conflict) {
      throw new BadRequestException(
        `Schedule conflict detected with trip ${conflict.tripCode}. Vehicle or Driver is already booked during this window.`,
      );
    }

    // Generate 4-digit OTP (keep existing OTP if reassigning)
    const startOtp =
      trip.startOtp || String(Math.floor(1000 + Math.random() * 9000));

    trip.vehicleId = vehicle.id;
    trip.driverId = driver.id;
    trip.assignedAt = new Date();
    trip.startOtp = startOtp;
    trip.status = TripStatus.ASSIGNED;
    await trip.save();

    return this.findTripById(trip.id);
  }

  async getAdminMonthlyReport(month?: number, year?: number) {
    const now = new Date();
    const targetYear = year || now.getFullYear();
    const targetMonth = month ? month - 1 : now.getMonth();

    const start = new Date(targetYear, targetMonth, 1, 0, 0, 0, 0);
    const end = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59, 999);

    const trips = await this.tripModel.findAll({
      where: {
        pickupTime: { [Op.between]: [start, end] },
      },
      include: [
        {
          model: User,
          as: 'employee',
          attributes: ['id', 'name', 'employeeId', 'department'],
        },
        { model: ServiceType },
        { model: VehicleCategory },
        { model: Vehicle },
        { model: User, as: 'driver', attributes: ['id', 'name', 'mobile'] },
      ],
      order: [['pickupTime', 'DESC']],
    });

    const summary = {
      totalTrips: trips.length,
      completedTrips: trips.filter((t) => t.status === TripStatus.COMPLETED)
        .length,
      pendingTrips: trips.filter((t) => t.status === TripStatus.PENDING).length,
      assignedTrips: trips.filter((t) =>
        [
          TripStatus.ASSIGNED,
          TripStatus.DRIVER_ARRIVED,
          TripStatus.IN_PROGRESS,
        ].includes(t.status),
      ).length,
      freeCancellations: trips.filter(
        (t) =>
          t.status === TripStatus.CANCELLED &&
          t.cancellationType === CancellationType.FREE,
      ).length,
      chargeableCancellations: trips.filter(
        (t) =>
          t.status === TripStatus.CANCELLED &&
          t.cancellationType === CancellationType.CHARGEABLE,
      ).length,
      corporateTrips: trips.filter((t) => t.bookingCategory === 'CORPORATE')
        .length,
      personalTrips: trips.filter((t) => t.bookingCategory === 'PERSONAL')
        .length,
      totalWaitingCharges: trips.reduce(
        (acc, t) => acc + (t.waitingCharges || 0),
        0,
      ),
    };

    return { summary, trips };
  }

  async getDriverTrips(driverId: string) {
    return this.tripModel.findAll({
      where: { driverId },
      attributes: { exclude: ['startOtp'] },
      include: [
        {
          model: User,
          as: 'employee',
          attributes: ['id', 'name', 'mobile', 'employeeId', 'department'],
        },
        { model: ServiceType },
        { model: VehicleCategory },
        { model: Vehicle, include: [VehicleCategory] },
      ],
      order: [['pickupTime', 'ASC']],
    });
  }

  async markDriverArrived(tripId: string, driverId: string) {
    const trip = await this.findTripById(tripId);
    if (trip.driverId !== driverId) {
      throw new ForbiddenException('You are not assigned to this trip');
    }
    if (trip.status !== TripStatus.ASSIGNED) {
      throw new BadRequestException(
        `Cannot mark arrival when trip is ${trip.status}`,
      );
    }

    trip.driverArrivedAt = new Date();
    trip.status = TripStatus.DRIVER_ARRIVED;
    await trip.save();

    return this.stripOtp(await this.findTripById(trip.id))
  }

  async verifyOtpAndStartTrip(tripId: string, driverId: string, otp: string) {
    const trip = await this.findTripById(tripId);
    if (trip.driverId !== driverId) {
      throw new ForbiddenException('You are not assigned to this trip');
    }
    if (
      ![TripStatus.ASSIGNED, TripStatus.DRIVER_ARRIVED].includes(trip.status)
    ) {
      throw new BadRequestException(
        `Cannot start trip from ${trip.status} status`,
      );
    }

    if (trip.startOtp !== otp.trim()) {
      throw new BadRequestException(
        'Invalid 4-digit OTP. Please confirm the code with the passenger.',
      );
    }

    const now = new Date();
    let waitingMinutes = 0;
    let waitingCharges = 0;

    // Calculate waiting minutes & charges if driver marked arrival earlier
    if (trip.driverArrivedAt) {
      const diffMs = now.getTime() - new Date(trip.driverArrivedAt).getTime();
      const totalWaitMins = Math.max(0, Math.floor(diffMs / 60000));
      const freeMins =
        trip.vehicle?.category?.freeWaitingMins ??
        trip.requestedCategory?.freeWaitingMins ??
        15;
      const ratePerMin =
        trip.vehicle?.category?.waitingChargePerMin ??
        trip.requestedCategory?.waitingChargePerMin ??
        2;

      const chargeableMins = Math.max(0, totalWaitMins - freeMins);
      waitingMinutes = totalWaitMins;
      waitingCharges = Number((chargeableMins * ratePerMin).toFixed(2));
    }

    trip.tripStartedAt = now;
    trip.waitingMinutes = waitingMinutes;
    trip.waitingCharges = waitingCharges;
    trip.status = TripStatus.IN_PROGRESS;
    await trip.save();

    return this.stripOtp(await this.findTripById(trip.id))
  }

  async completeTrip(tripId: string, driverId: string, dto?: CompleteTripDto) {
    const trip = await this.findTripById(tripId);
    if (trip.driverId !== driverId) {
      throw new ForbiddenException('You are not assigned to this trip');
    }
    if (trip.status !== TripStatus.IN_PROGRESS) {
      throw new BadRequestException(
        'Only an IN_PROGRESS trip can be marked as completed',
      );
    }

    const now = new Date();
    const startOdo = dto?.startOdometer ?? null;
    const endOdo = dto?.endOdometer ?? null;

    if (startOdo !== null && endOdo !== null && endOdo < startOdo) {
      throw new BadRequestException(
        'End odometer cannot be less than start odometer',
      );
    }

    const actualKm =
      startOdo !== null && endOdo !== null
        ? Number((endOdo - startOdo).toFixed(1))
        : trip.estimatedDistanceKm || 0;

    const tolls = Number((dto?.tollAndParkingCharges || 0).toFixed(2));
    const category = trip.vehicle?.category || trip.requestedCategory;
    const isAc = trip.requestedAcType === AcType.AC;
    const serviceCode = trip.serviceType?.code || 'INTRACITY_DROP';

    let subtotal = 0;

    if (serviceCode === 'INTRACITY_ROUND' && trip.rentalPackage) {
      const pkg = trip.rentalPackage;
      const pkgBase = isAc ? pkg.acPackagePrice : pkg.nonAcPackagePrice;
      const extraKm = Math.max(0, actualKm - pkg.includedKm);
      const elapsedHrs = trip.tripStartedAt
        ? Math.max(
            0,
            (now.getTime() - new Date(trip.tripStartedAt).getTime()) /
              (60 * 60 * 1000),
          )
        : pkg.includedHours;
      const extraHrs = Math.max(0, Math.ceil(elapsedHrs - pkg.includedHours));
      subtotal =
        pkgBase + extraKm * pkg.extraKmRate + extraHrs * pkg.extraHourRate;
    } else if (serviceCode === 'OUTSTATION' && category) {
      const rate = isAc ? category.acRatePerKm : category.nonAcRatePerKm;
      const billableKm = Math.max(
        actualKm,
        trip.estimatedDistanceKm || category.outstationMinKmPerDay,
      );
      subtotal =
        billableKm * rate +
        (trip.driverBataTotal || category.driverBataPerDay || 0);
    } else if (category) {
      const baseFare = isAc ? category.acBaseFare : category.nonAcBaseFare;
      const rate = isAc ? category.acRatePerKm : category.nonAcRatePerKm;
      const extraKm = Math.max(0, actualKm - category.baseIncludedKm);
      const airportToll =
        serviceCode === 'AIRPORT_BUSINESS'
          ? trip.airportTollCharge || category.airportTollFee
          : 0;
      subtotal = baseFare + extraKm * rate + airportToll;
    } else {
      subtotal = Number(((trip.estimatedFare || 0) / 1.05).toFixed(2));
    }

    const preTaxTotal = subtotal + (trip.waitingCharges || 0) + tolls;
    const gstAmount = Number((preTaxTotal * 0.05).toFixed(2));
    const finalTotalAmount = Number((preTaxTotal + gstAmount).toFixed(2));

    trip.tripCompletedAt = now;
    trip.startOdometer = startOdo;
    trip.endOdometer = endOdo;
    trip.actualDistanceKm = actualKm;
    trip.tollAndParkingCharges = tolls;
    trip.gstAmount = gstAmount;
    trip.finalTotalAmount = finalTotalAmount;
    trip.status = TripStatus.COMPLETED;
    await trip.save();

    return this.stripOtp(await this.findTripById(trip.id))
  }

  async rateTrip(tripId: string, employeeId: string, dto: RateTripDto) {
    const trip = await this.findTripById(tripId);
    if (trip.employeeId !== employeeId) {
      throw new ForbiddenException('You can only rate your own trips');
    }
    if (trip.status !== TripStatus.COMPLETED) {
      throw new BadRequestException('Only completed trips can be rated');
    }

    trip.rating = dto.rating;
    trip.feedback = dto.feedback?.trim() || null;
    await trip.save();

    return this.findTripById(trip.id);
  }

  async findTripById(id: string) {
    const trip = await this.tripModel.findByPk(id, {
      include: [
        {
          model: User,
          as: 'employee',
          attributes: [
            'id',
            'name',
            'email',
            'mobile',
            'employeeId',
            'department',
          ],
        },
        { model: ServiceType },
        { model: VehicleCategory },
        { model: Vehicle, include: [VehicleCategory] },
        {
          model: User,
          as: 'driver',
          attributes: ['id', 'name', 'mobile', 'licenseNo'],
        },
      ],
    });
    if (!trip) throw new NotFoundException('Trip not found');
    return trip;
  }

  private async generateTripCode(journeyDate: string): Promise<string> {
    const cleanDate = journeyDate.replace(/-/g, '');
    const rand = Math.floor(1000 + Math.random() * 9000);
    const code = `STL-${cleanDate}-${rand}`;
    const exists = await this.tripModel.findOne({ where: { tripCode: code } });
    return exists ? this.generateTripCode(journeyDate) : code;
  }

  private stripOtp(trip: Trip) {
    const json = trip.toJSON();
    delete json.startOtp;
    return json;
  }
}
