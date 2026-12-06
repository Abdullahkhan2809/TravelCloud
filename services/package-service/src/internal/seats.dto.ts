import { IsInt, Max, Min } from 'class-validator';

export class SeatsDto {
  @IsInt()
  @Min(1)
  @Max(50)
  seats: number;
}
