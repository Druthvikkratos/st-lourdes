import { Module } from '@nestjs/common';
import { TripsController } from './trips.controller';
import { TripsService } from './trips.service';
import { SequelizeModule } from '@nestjs/sequelize';
import { ServiceType } from '../../database/models/service-type.model';
import { Trip } from '../../database/models/trip.model';
import { User } from '../../database/models/user.model';
import { VehicleCategory } from '../../database/models/vehicle-category.model';
import { Vehicle } from '../../database/models/vehicle.model';
import { RentalPackage } from '../../database/models/rental-package.model';

@Module({
  imports: [SequelizeModule.forFeature([Trip, User, ServiceType, VehicleCategory, Vehicle, RentalPackage])],
  controllers: [TripsController],
  providers: [TripsService],
  exports: [TripsService],
})
export class TripsModule {}
