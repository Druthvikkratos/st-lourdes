import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import * as bcrypt from 'bcrypt';
import { User } from './models/user.model';
import { ServiceType } from './models/service-type.model';
import { VehicleCategory } from './models/vehicle-category.model';
import { Vehicle } from './models/vehicle.model';
import { AcType, UserRole } from './models/enums';
import { Sequelize } from 'sequelize';
import { RentalPackage } from './models/rental-package.model';

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectConnection() private readonly sequelize: Sequelize,
    @InjectModel(User) private userModel: typeof User,
    @InjectModel(ServiceType) private serviceModel: typeof ServiceType,
    @InjectModel(VehicleCategory) private categoryModel: typeof VehicleCategory,
    @InjectModel(Vehicle) private vehicleModel: typeof Vehicle,
    @InjectModel(RentalPackage) private rentalModel: typeof RentalPackage,
  ) {}

  async onApplicationBootstrap() {
    try {
      this.logger.log('Syncing PostgreSQL tables...');
      await this.sequelize.sync({ alter: true });
      this.logger.log('PostgreSQL tables synced successfully!');

      await this.seedUsers();
      await this.seedServices();
      await this.seedCategoriesAndVehicles();
      await this.seedRentalPackages();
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
        companyName: 'TechNova Solutions Pvt Ltd',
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
    const count = await this.categoryModel.count();
    if (count > 0) return;

    const categories = await this.categoryModel.bulkCreate([
      {
        name: 'Hatchback 4+1',
        seatCapacity: 4,
        acBaseFare: 180,
        acRatePerKm: 14,
        nonAcBaseFare: 150,
        nonAcRatePerKm: 12,
        waitingChargePerMin: 2,
      },
      {
        name: 'Sedan 4+1',
        seatCapacity: 4,
        acBaseFare: 220,
        acRatePerKm: 16,
        nonAcBaseFare: 180,
        nonAcRatePerKm: 14,
        waitingChargePerMin: 2,
      },
      {
        name: 'Prime Sedan 4+1',
        seatCapacity: 4,
        acBaseFare: 260,
        acRatePerKm: 18,
        nonAcBaseFare: 220,
        nonAcRatePerKm: 15,
        waitingChargePerMin: 3,
      },
      {
        name: 'SUV XL 6+1',
        seatCapacity: 6,
        acBaseFare: 350,
        acRatePerKm: 22,
        nonAcBaseFare: 300,
        nonAcRatePerKm: 19,
        waitingChargePerMin: 3,
      },
      {
        name: 'SUV XL+ 7+1',
        seatCapacity: 7,
        acBaseFare: 400,
        acRatePerKm: 24,
        nonAcBaseFare: 340,
        nonAcRatePerKm: 21,
        waitingChargePerMin: 4,
      },
      {
        name: 'Tempo Traveller 9+1',
        seatCapacity: 9,
        acBaseFare: 650,
        acRatePerKm: 28,
        nonAcBaseFare: 550,
        nonAcRatePerKm: 24,
        waitingChargePerMin: 5,
      },
      {
        name: 'Tempo Traveller 12+1',
        seatCapacity: 12,
        acBaseFare: 750,
        acRatePerKm: 30,
        nonAcBaseFare: 650,
        nonAcRatePerKm: 26,
        waitingChargePerMin: 5,
      },
      {
        name: 'Tempo Traveller 17+1',
        seatCapacity: 17,
        acBaseFare: 950,
        acRatePerKm: 35,
        nonAcBaseFare: 800,
        nonAcRatePerKm: 30,
        waitingChargePerMin: 6,
      },
      {
        name: 'Tempo Traveller 20+1',
        seatCapacity: 20,
        acBaseFare: 1100,
        acRatePerKm: 38,
        nonAcBaseFare: 950,
        nonAcRatePerKm: 33,
        waitingChargePerMin: 6,
      },
      {
        name: 'Minibus 21+1',
        seatCapacity: 21,
        acBaseFare: 1400,
        acRatePerKm: 44,
        nonAcBaseFare: 1200,
        nonAcRatePerKm: 38,
        waitingChargePerMin: 8,
      },
      {
        name: 'Minibus 25+1',
        seatCapacity: 25,
        acBaseFare: 1600,
        acRatePerKm: 48,
        nonAcBaseFare: 1400,
        nonAcRatePerKm: 42,
        waitingChargePerMin: 8,
      },
      {
        name: 'Minibus 32+1',
        seatCapacity: 32,
        acBaseFare: 2000,
        acRatePerKm: 55,
        nonAcBaseFare: 1750,
        nonAcRatePerKm: 48,
        waitingChargePerMin: 10,
      },
      {
        name: 'Bus 40+1',
        seatCapacity: 40,
        acBaseFare: 2500,
        acRatePerKm: 65,
        nonAcBaseFare: 2200,
        nonAcRatePerKm: 58,
        waitingChargePerMin: 12,
      },
      {
        name: 'Bus 49+1',
        seatCapacity: 49,
        acBaseFare: 3000,
        acRatePerKm: 75,
        nonAcBaseFare: 2600,
        nonAcRatePerKm: 65,
        waitingChargePerMin: 15,
      },
    ]);

    const sedan = categories.find((c) => c.name === 'Sedan 4+1')!;
    const suv = categories.find((c) => c.name === 'SUV XL+ 7+1')!;
    const tempo = categories.find((c) => c.name === 'Tempo Traveller 12+1')!;

    await this.vehicleModel.bulkCreate([
      {
        vehicleName: 'Maruti Swift Dzire',
        vehicleNo: 'KA-01-AB-4521',
        acType: AcType.AC,
        categoryId: sedan.id,
      },
      {
        vehicleName: 'Tata Tigor',
        vehicleNo: 'KA-01-AB-4522',
        acType: AcType.NON_AC,
        categoryId: sedan.id,
      },
      {
        vehicleName: 'Toyota Innova Crysta',
        vehicleNo: 'KA-05-XY-8899',
        acType: AcType.AC,
        categoryId: suv.id,
      },
      {
        vehicleName: 'Force Tempo Traveller',
        vehicleNo: 'KA-03-TT-3344',
        acType: AcType.NON_AC,
        categoryId: tempo.id,
      },
    ]);
    this.logger.log('Seeded 14 vehicle categories and sample AC/Non-AC fleet');
  }

  private async seedRentalPackages() {
    const count = await this.rentalModel.count();
    if (count > 0) return;

    const hatchback = await this.categoryModel.findOne({
      where: { name: 'Hatchback 4+1' },
    });
    const sedan = await this.categoryModel.findOne({
      where: { name: 'Sedan 4+1' },
    });
    const suv = await this.categoryModel.findOne({
      where: { name: 'SUV XL+ 7+1' },
    });

    const packagesToCreate = [];
    if (hatchback) {
      packagesToCreate.push(
        {
          name: '4 Hrs / 40 Km Package',
          includedHours: 4,
          includedKm: 40,
          categoryId: hatchback.id,
          acPackagePrice: 950,
          nonAcPackagePrice: 800,
          extraHourRate: 130,
          extraKmRate: 13,
        },
        {
          name: '8 Hrs / 80 Km Package',
          includedHours: 8,
          includedKm: 80,
          categoryId: hatchback.id,
          acPackagePrice: 1800,
          nonAcPackagePrice: 1550,
          extraHourRate: 130,
          extraKmRate: 13,
        },
      );
    }
    if (sedan) {
      packagesToCreate.push(
        {
          name: '4 Hrs / 40 Km Package',
          includedHours: 4,
          includedKm: 40,
          categoryId: sedan.id,
          acPackagePrice: 1100,
          nonAcPackagePrice: 950,
          extraHourRate: 150,
          extraKmRate: 15,
        },
        {
          name: '8 Hrs / 80 Km Package',
          includedHours: 8,
          includedKm: 80,
          categoryId: sedan.id,
          acPackagePrice: 2100,
          nonAcPackagePrice: 1850,
          extraHourRate: 150,
          extraKmRate: 15,
        },
      );
    }
    if (suv) {
      packagesToCreate.push(
        {
          name: '4 Hrs / 40 Km Package',
          includedHours: 4,
          includedKm: 40,
          categoryId: suv.id,
          acPackagePrice: 1650,
          nonAcPackagePrice: 1450,
          extraHourRate: 220,
          extraKmRate: 22,
        },
        {
          name: '8 Hrs / 80 Km Package',
          includedHours: 8,
          includedKm: 80,
          categoryId: suv.id,
          acPackagePrice: 3100,
          nonAcPackagePrice: 2750,
          extraHourRate: 220,
          extraKmRate: 22,
        },
      );
    }

    if (packagesToCreate.length > 0) {
      await this.rentalModel.bulkCreate(packagesToCreate);
      this.logger.log('Seeded default Intracity Round Rental Packages');
    }
  }
}
