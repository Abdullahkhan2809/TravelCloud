import { IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';

export class ItineraryDayDto {
  @IsInt()
  @Min(1)
  @Max(365)
  day: number;

  @IsString()
  @Length(2, 150)
  title: string;

  @IsOptional()
  @IsString()
  @Length(1, 2000)
  description?: string;

  @IsOptional()
  @IsString()
  @Length(2, 150)
  location?: string;
}
