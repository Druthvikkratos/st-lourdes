import { IsNumber, IsOptional, Min } from 'class-validator';

export class CompleteTripDto {
  @IsNumber()
  @Min(0)
  @IsOptional()
  startOdometer?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  endOdometer?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  tollAndParkingCharges?: number;
}