import {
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
import { AcType, BookingCategory } from '../../database/models/enums';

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
  journeyDate: string; // YYYY-MM-DD

  @IsDateString()
  pickupTime: string; // ISO Timestamp

  @IsInt()
  @Min(1)
  @Max(72)
  @IsOptional()
  estimatedDurationHours?: number; // Defaults to 2 hrs for intracity, 12 hrs for outstation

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
}