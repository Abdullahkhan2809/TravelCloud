import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PackageStatus } from '../../generated/prisma/enums.js';

export class PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;
}

/** Agency dashboard listing (tenant comes from the token, never the query). */
export class ListPackagesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(PackageStatus)
  status?: PackageStatus;
}

/** Public catalogue listing: published packages only. */
export class PublicListPackagesQueryDto extends PaginationQueryDto {
  /** Optional: browse one agency's catalogue. Read-only, published data only. */
  @IsOptional()
  @IsUUID()
  agencyId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  destination?: string;
}
