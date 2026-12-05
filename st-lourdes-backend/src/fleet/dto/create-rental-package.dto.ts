import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class CreateRentalPackageDto {
  @IsString() @IsNotEmpty() name: string;
  @IsInt() @Min(1) includedHours: number;
  @IsInt() @Min(5) includedKm: number;
  @IsUUID() categoryId: string;
  @IsNumber() @Min(0) acPackagePrice: number;
  @IsNumber() @Min(0) nonAcPackagePrice: number;
  @IsNumber() @Min(0) extraHourRate: number;
  @IsNumber() @Min(0) extraKmRate: number;
}
