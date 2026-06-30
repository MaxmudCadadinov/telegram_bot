import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

function trimValue({ value }: { value: unknown }) {
  return typeof value === 'string' ? value.trim() : value;
}

export class ExchangeStorefrontSessionDto {
  @Transform(trimValue)
  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  token!: string;

  @Transform(trimValue)
  @IsString()
  @IsNotEmpty()
  @MaxLength(10000)
  initData!: string;
}
