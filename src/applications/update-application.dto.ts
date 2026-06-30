import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { OrderStatus } from './enums';

function trimValue({ value }: { value: unknown }) {
  return typeof value === 'string' ? value.trim() : value;
}

export class UpdateApplicationDto {
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @Transform(trimValue)
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comment?: string | null;
}
