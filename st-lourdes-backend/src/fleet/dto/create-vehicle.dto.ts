import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { AcType } from '../../database/models/enums';

export class CreateVehicleDto {
  @IsString()
  @IsNotEmpty()
  vehicleName: string;

  @IsString()
  @IsNotEmpty()
  vehicleNo: string;

  @IsEnum(AcType)
  acType: AcType;

  @IsUUID()
  categoryId: string;

  @IsBoolean()
  @IsOptional()
  isAvailable?: boolean;
}
