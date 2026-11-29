import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ServiceType } from '../database/models/service-type.model';
import { VehicleCategory } from '../database/models/vehicle-category.model';
import { Vehicle } from '../database/models/vehicle.model';
import { FleetService } from './fleet-service.service';
import { FleetController } from './fleet.controller';

@Module({
  imports: [
    SequelizeModule.forFeature([Vehicle, VehicleCategory, ServiceType]),
  ],
  controllers: [FleetController],
  providers: [FleetService],
  exports: [FleetService],
})
export class FleetModule {}
