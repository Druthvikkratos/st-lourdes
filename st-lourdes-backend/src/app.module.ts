import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { User } from './database/models/user.model';
import { ServiceType } from './database/models/service-type.model';
import { Trip } from './database/models/trip.model';
import { VehicleCategory } from './database/models/vehicle-category.model';
import { Vehicle } from './database/models/vehicle.model';
import { AuthModule } from './auth/auth.module';
import { SeedService } from './database/seed.service';
import { UsersModule } from './users/users/users.module';
import { TripsModule } from './trips/trips/trips.module';
import { FleetModule } from './fleet/fleet/fleet.module';
import { RentalPackage } from './database/models/rental-package.model';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    SequelizeModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        dialect: 'postgres',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: config.get<number>('DB_PORT', 5432),
        username: config.get<string>('DB_USER', 'postgres'),
        password: config.get<string>('DB_PASS', 'postgres'),
        database: config.get<string>('DB_NAME', 'stlourdes_db'),
        models: [
          User,
          ServiceType,
          VehicleCategory,
          Vehicle,
          Trip,
          RentalPackage,
        ],
        autoLoadModels: true,
        synchronize: true,
        sync: { alter: true }, // Automatically adds new columns without migrations!
        logging: false,
      }),
    }),
    SequelizeModule.forFeature([
      User,
      ServiceType,
      VehicleCategory,
      Vehicle,
      Trip,
      RentalPackage,
    ]),
    AuthModule,
    FleetModule,
    UsersModule,
    TripsModule,
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    SeedService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
