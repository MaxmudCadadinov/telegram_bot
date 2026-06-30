import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';

function trimValue({ value }: { value: unknown }) {
  return typeof value === 'string' ? value.trim() : value;
}

export class CreateApplicationDto {
  @Type(() => Number)
  @IsInt()
  productId!: number;

  @Transform(trimValue)
  @ValidateIf(
    (_, value) => value !== undefined && value !== null && value !== '',
  )
  @IsString()
  @IsNotEmpty()
  telegramId!: string;

  @Transform(trimValue)
  @IsOptional()
  @IsString()
  @MaxLength(255)
  telegramUsername?: string | null;

  @Transform(trimValue)
  @IsOptional()
  @IsString()
  @MaxLength(255)
  telegramFirstName?: string | null;

  @Transform(trimValue)
  @IsOptional()
  @IsString()
  @MaxLength(255)
  telegramLastName?: string | null;

  @Transform(trimValue)
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comment?: string | null;

  @Transform(trimValue)
  @IsString()
  @IsNotEmpty()
  @Matches(/^\+998\d{9}$/)
  telephone!: string;
}
