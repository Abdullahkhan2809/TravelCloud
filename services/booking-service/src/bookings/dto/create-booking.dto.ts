import { IsEmail, IsInt, IsString, IsUUID, Length, Max, Min } from 'class-validator';

export class CreateBookingDto {
  @IsUUID()
  packageId: string;

  @IsString()
  @Length(2, 100)
  customerName: string;

  @IsEmail()
  customerEmail: string;

  @IsInt()
  @Min(1)
  @Max(50)
  seats: number;
}
