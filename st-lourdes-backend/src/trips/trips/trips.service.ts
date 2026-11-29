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
import { CancellationType, TripStatus } from '../../database/models/enums';
import { CreateTripDto } from '../dto/create-trip.dto';
import { Vehicle } from '../../database/models/vehicle.model';
import { User } from '../../database/models/user.model';
import { Op } from 'sequelize';
import { CancelTripDto } from '../dto/cancel-trip.dto';

@Injectable()
export class TripsService {
  private readonly MONTHLY_FREE_CANCEL_LIMIT = 3;

  constructor(
    @InjectModel(Trip) private tripModel: typeof Trip,
    @InjectModel(VehicleCategory) private categoryModel: typeof VehicleCategory,
    @InjectModel(ServiceType) private serviceModel: typeof ServiceType,
  ) {}

  async createBooking(employeeId: string, dto: CreateTripDto) {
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

    const pickup = new Date(dto.pickupTime);
    if (isNaN(pickup.getTime())) {
      throw new BadRequestException('Invalid pickup date/time');
    }
    if (pickup.getTime() < Date.now() - 5 * 60 * 1000) {
      throw new BadRequestException('Pickup time cannot be in the past');
    }

    const defaultHours = service.code === 'OUTSTATION' ? 12 : 2;
    const durationHours = dto.estimatedDurationHours || defaultHours;
    const estimatedEndTime = new Date(
      pickup.getTime() + durationHours * 60 * 60 * 1000,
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
      pickupTime: pickup,
      estimatedEndTime,
      pickupAddress: dto.pickupAddress.trim(),
      pickupLat: dto.pickupLat ?? null,
      pickupLng: dto.pickupLng ?? null,
      dropAddress: dto.dropAddress.trim(),
      dropLat: dto.dropLat ?? null,
      dropLng: dto.dropLng ?? null,
      remarks: dto.remarks?.trim() || null,
      status: TripStatus.PENDING,
    });

    return this.findTripById(created.id);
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
}
