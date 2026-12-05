import { IsNumber, IsOptional, Min } from 'class-validator';

export class UpdateCategoryTariffDto {
  @IsNumber() @Min(0) @IsOptional() baseIncludedKm?: number;
  @IsNumber() @Min(0) @IsOptional() acBaseFare?: number;
  @IsNumber() @Min(0) @IsOptional() acRatePerKm?: number;
  @IsNumber() @Min(0) @IsOptional() nonAcBaseFare?: number;
  @IsNumber() @Min(0) @IsOptional() nonAcRatePerKm?: number;
  @IsNumber() @Min(0) @IsOptional() outstationMinKmPerDay?: number;
  @IsNumber() @Min(0) @IsOptional() driverBataPerDay?: number;
  @IsNumber() @Min(0) @IsOptional() airportTollFee?: number;
  @IsNumber() @Min(0) @IsOptional() nightAllowance?: number;
  @IsNumber() @Min(0) @IsOptional() waitingChargePerMin?: number;
  @IsNumber() @Min(0) @IsOptional() freeWaitingMins?: number;
}