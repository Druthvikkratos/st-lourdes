import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CancelTripDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(250)
  cancellationReason: string;
}