import {
  IsDateString,
  IsDecimal,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreatePackageDto {
  @IsString()
  @Length(3, 150)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @IsString()
  @Length(2, 120)
  destination: string;

  @IsInt()
  @Min(1)
  @Max(365)
  durationDays: number;

  /** Decimal string such as "1499.99". Strings avoid float rounding on money. */
  @IsDecimal({ decimal_digits: '0,2', force_decimal: false })
  price: string;

  /** ISO 4217 code, e.g. "PKR", "USD". */
  @Matches(/^[A-Z]{3}$/, {
    message: 'currency must be a 3-letter ISO 4217 code',
  })
  currency: string;

  @IsInt()
  @Min(1)
  @Max(10000)
  capacity: number;

  /** YYYY-MM-DD */
  @IsOptional()
  @IsDateString({ strict: true })
  startDate?: string;

  /** YYYY-MM-DD */
  @IsOptional()
  @IsDateString({ strict: true })
  endDate?: string;
}
