import { IsNotEmpty, IsString, Length } from 'class-validator';

export class VerifyOtpDto {
  @IsString()
  @IsNotEmpty()
  @Length(4, 4, { message: 'Start OTP must be exactly 4 digits' })
  otp: string;
}