import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { ServiceType } from '../../database/models/service-type.model';
import { VehicleCategory } from '../../database/models/vehicle-category.model';
import { Vehicle } from '../../database/models/vehicle.model';
import { CreateServiceDto } from '../dto/create-service.dto';
import { CreateVehicleDto } from '../dto/create-vehicle.dto';



@Injectable()
export class FleetService{
  constructor(
    @InjectModel(Vehicle) private vehicleModel: typeof Vehicle,
    @InjectModel(VehicleCategory) private categoryModel: typeof VehicleCategory,
    @InjectModel(ServiceType) private serviceModel: typeof ServiceType,
  ) {}

  getCategories() {
    return this.categoryModel.findAll({
      order: [
        ['seatCapacity', 'ASC'],
        ['name', 'ASC'],
      ],
    });
  }

  // Service Types
  getServices(onlyActive = false) {
    return this.serviceModel.findAll({
      where: onlyActive ? { isActive: true } : undefined,
      order: [['createdAt', 'ASC']],
    });
  }

  async createService(dto: CreateServiceDto) {
    const code = dto.code.toUpperCase().trim().replace(/\s+/g, '_');
    const exists = await this.serviceModel.findOne({ where: { code } });
    if (exists) throw new ConflictException('Service code already exists');
    return this.serviceModel.create({ name: dto.name.trim(), code });
  }

  async toggleService(id: string) {
    const service = await this.serviceModel.findByPk(id);
    if (!service) throw new NotFoundException('Service not found');
    service.isActive = !service.isActive;
    return service.save();
  }

  // Vehicles (With AC / Non-AC & Category relation)
  getVehicles() {
    return this.vehicleModel.findAll({
      include: [{ model: VehicleCategory }],
      order: [['createdAt', 'DESC']],
    });
  }

  async createVehicle(dto: CreateVehicleDto) {
    const normalizedNo = dto.vehicleNo.toUpperCase().trim();
    const exists = await this.vehicleModel.findOne({
      where: { vehicleNo: normalizedNo },
    });
    if (exists)
      throw new ConflictException(`Vehicle ${normalizedNo} already exists`);

    const category = await this.categoryModel.findByPk(dto.categoryId);
    if (!category) throw new NotFoundException('Invalid vehicle category');

    const created = await this.vehicleModel.create({
      vehicleName: dto.vehicleName.trim(),
      vehicleNo: normalizedNo,
      acType: dto.acType,
      categoryId: dto.categoryId,
      isAvailable: dto.isAvailable ?? true,
    });

    return this.vehicleModel.findByPk(created.id, {
      include: [VehicleCategory],
    });
  }

  async toggleVehicleAvailability(id: string) {
    const vehicle = await this.vehicleModel.findByPk(id, {
      include: [VehicleCategory],
    });
    if (!vehicle) throw new NotFoundException('Vehicle not found');
    vehicle.isAvailable = !vehicle.isAvailable;
    return vehicle.save();
  }
}
