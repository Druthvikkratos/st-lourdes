import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { TripsService } from './trips.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../database/models/enums';
import { CancelTripDto } from '../dto/cancel-trip.dto';
import { CreateTripDto } from '../dto/create-trip.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('trips')
export class TripsController {
  constructor(private readonly tripsService: TripsService) {}

  @Roles(UserRole.EMPLOYEE)
  @Post('book')
  bookTrip(@CurrentUser() user: any, @Body() dto: CreateTripDto) {
    return this.tripsService.createBooking(user.id, dto);
  }

  @Roles(UserRole.EMPLOYEE)
  @Get('my-bookings')
  getMyBookings(@CurrentUser() user: any) {
    return this.tripsService.getEmployeeTrips(user.id);
  }

  @Roles(UserRole.EMPLOYEE)
  @Get('my-cancellation-stats')
  getMyCancellationStats(@CurrentUser() user: any) {
    return this.tripsService.getEmployeeCancellationStats(user.id);
  }

  @Roles(UserRole.EMPLOYEE)
  @Patch(':id/cancel')
  cancelTrip(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() dto: CancelTripDto,
  ) {
    return this.tripsService.cancelEmployeeTrip(id, user.id, dto);
  }
}
