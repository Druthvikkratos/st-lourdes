import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { FleetService } from './fleet-service.service';
import { FleetController } from './fleet.controller';
import { ServiceType } from '../../database/models/service-type.model';
import { VehicleCategory } from '../../database/models/vehicle-category.model';
import { Vehicle } from '../../database/models/vehicle.model';
import { RentalPackage } from '../../database/models/rental-package.model';

@Module({
  imports: [
    SequelizeModule.forFeature([Vehicle, VehicleCategory, ServiceType, RentalPackage]),
  ],
  controllers: [FleetController],
  providers: [FleetService],
  exports: [FleetService],
})
export class FleetModule {}
