import { IsNotEmpty, IsUUID } from 'class-validator';

export class AssignTripDto {
  @IsUUID()
  @IsNotEmpty()
  vehicleId: string;

  @IsUUID()
  @IsNotEmpty()
  driverId: string;
}