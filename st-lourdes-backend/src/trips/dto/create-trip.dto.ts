import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { AcType, BookingCategory, DailyShiftType, OutstationTripType } from '../../database/models/enums';

export class CreateTripDto {
  @IsEnum(BookingCategory)
  bookingCategory: BookingCategory;

  @IsUUID()
  serviceTypeId: string;

  @IsUUID()
  requestedCategoryId: string;

  @IsEnum(AcType)
  requestedAcType: AcType;

  @IsInt()
  @Min(1)
  @Max(49)
  passengerCount: number;

  @IsDateString()
  journeyDate: string;

  @IsDateString()
  pickupTime: string;

  @IsInt()
  @Min(1)
  @Max(240)
  @IsOptional()
  estimatedDurationHours?: number;

  @IsString()
  @IsNotEmpty()
  pickupAddress: string;

  @IsNumber()
  @IsOptional()
  pickupLat?: number;

  @IsNumber()
  @IsOptional()
  pickupLng?: number;

  @IsString()
  @IsNotEmpty()
  dropAddress: string;

  @IsNumber()
  @IsOptional()
  dropLat?: number;

  @IsNumber()
  @IsOptional()
  dropLng?: number;

  @IsString()
  @IsOptional()
  remarks?: string;

  @IsUUID()
  @IsOptional()
  rentalPackageId?: string;

  @IsString()
  @IsOptional()
  flightNumber?: string;

  @IsEnum(OutstationTripType)
  @IsOptional()
  outstationType?: OutstationTripType;

  @IsDateString()
  @IsOptional()
  returnDate?: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  estimatedDistanceKm?: number;

  @IsDateString()
  @IsOptional()
  subscriptionEndDate?: string;

  @IsEnum(DailyShiftType)
  @IsOptional()
  dailyShiftType?: DailyShiftType;

  @IsString()
  @IsOptional()
  returnPickupTimeOnly?: string;

  @IsBoolean()
  @IsOptional()
  skipWeekends?: boolean;

  @IsArray()
  @IsOptional()
  skipWeekdays?: number[];
}