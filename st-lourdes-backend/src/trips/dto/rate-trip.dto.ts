import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class RateTripDto {
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @IsString()
  @IsOptional()
  @MaxLength(300)
  feedback?: string;
}