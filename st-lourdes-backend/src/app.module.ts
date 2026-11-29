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
        models: [User, ServiceType, VehicleCategory, Vehicle, Trip],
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
    ]),
    AuthModule,
    FleetModule,
    UsersModule,
    TripsModule
  ],
  controllers: [AppController],
  providers: [AppService, SeedService],
})
export class AppModule {}
