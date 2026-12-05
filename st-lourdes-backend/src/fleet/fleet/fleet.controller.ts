import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { FleetService } from './fleet-service.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UserRole } from '../../database/models/enums';
import { CreateServiceDto } from '../dto/create-service.dto';
import { CreateVehicleDto } from '../dto/create-vehicle.dto';
import { UpdateCategoryTariffDto } from '../dto/update-category-tariff.dto';
import { CreateRentalPackageDto } from '../dto/create-rental-package.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('fleet')
export class FleetController {
  constructor(private readonly fleetService: FleetService) {}

  @Get('categories')
  getCategories() {
    return this.fleetService.getCategories();
  }

  @Roles(UserRole.ADMIN)
  @Patch('categories/:id/tariff')
  updateTariff(@Param('id') id: string, @Body() dto: UpdateCategoryTariffDto) {
    return this.fleetService.updateCategoryTariff(id, dto);
  }

  @Get('rental-packages')
  getRentalPackages() {
    return this.fleetService.getRentalPackages();
  }

  @Roles(UserRole.ADMIN)
  @Post('rental-packages')
  createRentalPackage(@Body() dto: CreateRentalPackageDto) {
    return this.fleetService.createRentalPackage(dto);
  }

  @Roles(UserRole.ADMIN)
  @Delete('rental-packages/:id')
  deleteRentalPackage(@Param('id') id: string) {
    return this.fleetService.deleteRentalPackage(id);
  }

  @Get('services')
  getServices() {
    return this.fleetService.getServices(false);
  }

  // Admin-only Master CRUD
  @Roles(UserRole.ADMIN)
  @Post('services')
  createService(@Body() dto: CreateServiceDto) {
    return this.fleetService.createService(dto);
  }

  @Roles(UserRole.ADMIN)
  @Patch('services/:id/toggle')
  toggleService(@Param('id') id: string) {
    return this.fleetService.toggleService(id);
  }

  @Roles(UserRole.ADMIN)
  @Get('vehicles')
  getVehicles() {
    return this.fleetService.getVehicles();
  }

  @Roles(UserRole.ADMIN)
  @Post('vehicles')
  createVehicle(@Body() dto: CreateVehicleDto) {
    return this.fleetService.createVehicle(dto);
  }

  @Roles(UserRole.ADMIN)
  @Patch('vehicles/:id/toggle')
  toggleVehicle(@Param('id') id: string) {
    return this.fleetService.toggleVehicleAvailability(id);
  }
}
