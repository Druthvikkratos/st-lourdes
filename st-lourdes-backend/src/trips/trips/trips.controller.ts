import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { TripsService } from './trips.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { TripStatus, UserRole } from '../../database/models/enums';
import { CancelTripDto } from '../dto/cancel-trip.dto';
import { CreateTripDto } from '../dto/create-trip.dto';
import { AssignTripDto } from '../dto/assign-trip.dto';
import { VerifyOtpDto } from '../dto/verify-otp.dto';
import { CompleteTripDto } from '../dto/complete-trip.dto';
import { RateTripDto } from '../dto/rate-trip.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('trips')
export class TripsController {
  constructor(private readonly tripsService: TripsService) {}

  @Roles(UserRole.EMPLOYEE, UserRole.PUBLIC)
  @Post('book')
  bookTrip(@CurrentUser() user: any, @Body() dto: CreateTripDto) {
    return this.tripsService.createBooking(user, dto);
  }

  @Roles(UserRole.EMPLOYEE, UserRole.PUBLIC)
  @Get('my-bookings')
  getMyBookings(@CurrentUser() user: any) {
    return this.tripsService.getEmployeeTrips(user.id);
  }

  @Roles(UserRole.EMPLOYEE, UserRole.PUBLIC)
  @Get('my-cancellation-stats')
  getMyCancellationStats(@CurrentUser() user: any) {
    return this.tripsService.getEmployeeCancellationStats(user.id);
  }

  @Roles(UserRole.EMPLOYEE, UserRole.PUBLIC)
  @Patch(':id/cancel')
  cancelTrip(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() dto: CancelTripDto,
  ) {
    return this.tripsService.cancelEmployeeTrip(id, user.id, dto);
  }

  @Roles(UserRole.EMPLOYEE, UserRole.PUBLIC)
  @Patch(':id/rate')
  rateTrip(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() dto: RateTripDto,
  ) {
    return this.tripsService.rateTrip(id, user.id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Get('admin/all')
  getAllTrips(@Query('status') status?: TripStatus) {
    return this.tripsService.getAllTripsForAdmin(status);
  }

  @Roles(UserRole.ADMIN)
  @Get('admin/monthly-report')
  getMonthlyReport(
    @Query('month') month?: string,
    @Query('year') year?: string,
  ) {
    return this.tripsService.getAdminMonthlyReport(
      month ? Number(month) : undefined,
      year ? Number(year) : undefined,
    );
  }

  @Roles(UserRole.ADMIN)
  @Get('admin/:id/available-resources')
  getAvailableResources(@Param('id') id: string) {
    return this.tripsService.getAvailableResourcesForTrip(id);
  }

  @Roles(UserRole.ADMIN)
  @Patch('admin/:id/assign')
  assignTrip(@Param('id') id: string, @Body() dto: AssignTripDto) {
    return this.tripsService.assignTrip(id, dto);
  }

  @Roles(UserRole.DRIVER)
  @Get('driver/my-trips')
  getDriverTrips(@CurrentUser() user: any) {
    return this.tripsService.getDriverTrips(user.id);
  }

  @Roles(UserRole.DRIVER)
  @Patch('driver/:id/arrived')
  markArrived(@Param('id') id: string, @CurrentUser() user: any) {
    return this.tripsService.markDriverArrived(id, user.id);
  }

  @Roles(UserRole.DRIVER)
  @Patch('driver/:id/start')
  verifyOtpAndStart(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() dto: VerifyOtpDto,
  ) {
    return this.tripsService.verifyOtpAndStartTrip(id, user.id, dto.otp);
  }

  @Roles(UserRole.DRIVER)
  @Patch('driver/:id/complete')
  completeTrip(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() dto: CompleteTripDto,
  ) {
    return this.tripsService.completeTrip(id, user.id, dto);
  }
}
