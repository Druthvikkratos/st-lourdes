import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import * as bcrypt from 'bcrypt';
import { User } from './models/user.model';
import { ServiceType } from './models/service-type.model';
import { VehicleCategory } from './models/vehicle-category.model';
import { Vehicle } from './models/vehicle.model';
import { AcType, UserRole } from './models/enums';
import { Sequelize } from 'sequelize';

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectConnection() private readonly sequelize: Sequelize,
    @InjectModel(User) private userModel: typeof User,
    @InjectModel(ServiceType) private serviceModel: typeof ServiceType,
    @InjectModel(VehicleCategory) private categoryModel: typeof VehicleCategory,
    @InjectModel(Vehicle) private vehicleModel: typeof Vehicle,
  ) {}

  async onApplicationBootstrap() {
    try {
      await this.seedUsers();
      await this.seedServices();
      await this.seedCategoriesAndVehicles();
    } catch (error) {
      this.logger.error(
        'Seed failed',
        error instanceof Error ? error.stack : error,
      );
    }
  }

  private async seedUsers() {
    const count = await this.userModel.count();
    if (count > 0) return;

    const password = await bcrypt.hash('Password@123', 10);
    await this.userModel.bulkCreate([
      {
        name: 'Transport Admin',
        email: 'admin@stlourdes.com',
        password,
        mobile: '9876543210',
        role: UserRole.ADMIN,
      },
      {
        name: 'Arun Kumar',
        email: 'employee@stlourdes.com',
        password,
        mobile: '9876543211',
        role: UserRole.EMPLOYEE,
        employeeId: 'EMP-101',
        department: 'Engineering',
      },
      {
        name: 'Karthik Raja',
        email: 'driver@stlourdes.com',
        password,
        mobile: '9876543212',
        role: UserRole.DRIVER,
        licenseNo: 'TN-01-20180012345',
        isOnDuty: true,
      },
    ]);
    this.logger.log('Seeded default Admin, Employee, and Driver accounts');
  }

  private async seedServices() {
    const count = await this.serviceModel.count();
    if (count > 0) return;

    await this.serviceModel.bulkCreate([
      { name: 'Intracity Pick & Drop Trip', code: 'INTRACITY_DROP' },
      { name: 'Intracity Round Package Trip', code: 'INTRACITY_ROUND' },
      { name: 'Airport Business Trip', code: 'AIRPORT_BUSINESS' },
      { name: 'Intercity / Outstation Trip', code: 'OUTSTATION' },
      { name: 'Corporate Daily Pick & Drop Package', code: 'CORPORATE_DAILY' },
      { name: 'Personal Family & Friends Trip', code: 'PERSONAL_TRIP' },
    ]);
    this.logger.log('Seeded 6 service types');
  }

  private async seedCategoriesAndVehicles() {
    if ((await this.categoryModel.count()) === 0) {
      await this.categoryModel.bulkCreate([
        {
          name: 'Hatchback 4+1',
          seatCapacity: 4,
          baseRatePerKm: 12,
          waitingChargePerMin: 2,
        },
        {
          name: 'Sedan 4+1',
          seatCapacity: 4,
          baseRatePerKm: 14,
          waitingChargePerMin: 2,
        },
        {
          name: 'Prime Sedan 4+1',
          seatCapacity: 4,
          baseRatePerKm: 16,
          waitingChargePerMin: 3,
        },
        {
          name: 'SUV XL 6+1',
          seatCapacity: 6,
          baseRatePerKm: 20,
          waitingChargePerMin: 3,
        },
        {
          name: 'SUV XL+ 7+1',
          seatCapacity: 7,
          baseRatePerKm: 22,
          waitingChargePerMin: 4,
        },
        {
          name: 'Tempo Traveller 9+1',
          seatCapacity: 9,
          baseRatePerKm: 26,
          waitingChargePerMin: 5,
        },
        {
          name: 'Tempo Traveller 12+1',
          seatCapacity: 12,
          baseRatePerKm: 28,
          waitingChargePerMin: 5,
        },
        {
          name: 'Tempo Traveller 17+1',
          seatCapacity: 17,
          baseRatePerKm: 32,
          waitingChargePerMin: 6,
        },
        {
          name: 'Tempo Traveller 20+1',
          seatCapacity: 20,
          baseRatePerKm: 35,
          waitingChargePerMin: 6,
        },
        {
          name: 'Minibus 21+1',
          seatCapacity: 21,
          baseRatePerKm: 40,
          waitingChargePerMin: 8,
        },
        {
          name: 'Minibus 25+1',
          seatCapacity: 25,
          baseRatePerKm: 45,
          waitingChargePerMin: 8,
        },
        {
          name: 'Minibus 32+1',
          seatCapacity: 32,
          baseRatePerKm: 50,
          waitingChargePerMin: 10,
        },
        {
          name: 'Bus 40+1',
          seatCapacity: 40,
          baseRatePerKm: 60,
          waitingChargePerMin: 12,
        },
        {
          name: 'Bus 49+1',
          seatCapacity: 49,
          baseRatePerKm: 70,
          waitingChargePerMin: 15,
        },
      ]);
      this.logger.log('Seeded 14 vehicle categories');
    }

    if ((await this.vehicleModel.count()) === 0) {
      const find = async (name: string) => {
        const cat = await this.categoryModel.findOne({ where: { name } });
        if (!cat) throw new Error(`Category not found: ${name}`);
        return cat.id;
      };

      const sedanId = await find('Sedan 4+1');
      const suvId = await find('SUV XL+ 7+1');
      const tempoId = await find('Tempo Traveller 12+1');

      await this.vehicleModel.bulkCreate([
        {
          vehicleName: 'Maruti Swift Dzire',
          vehicleNo: 'TN-09-CD-4521',
          acType: AcType.AC,
          categoryId: sedanId,
        },
        {
          vehicleName: 'Tata Tigor',
          vehicleNo: 'TN-09-CD-4522',
          acType: AcType.NON_AC,
          categoryId: sedanId,
        },
        {
          vehicleName: 'Toyota Innova Crysta',
          vehicleNo: 'TN-01-XY-8899',
          acType: AcType.AC,
          categoryId: suvId,
        },
        {
          vehicleName: 'Force Tempo Traveller',
          vehicleNo: 'TN-07-TT-3344',
          acType: AcType.NON_AC,
          categoryId: tempoId,
        },
      ]);
      this.logger.log('Seeded sample AC/Non-AC fleet');
    }
  }
}
