import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

function trimValue({ value }: { value: unknown }) {
  return typeof value === 'string' ? value.trim() : value;
}

export class LoginDto {
  @Transform(trimValue)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  login!: string;

  @Transform(trimValue)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  password!: string;
}

export class UpdateAdminCredentialsDto {
  @Transform(trimValue)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  currentPassword!: string;

  @Transform(trimValue)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  newLogin!: string;

  @Transform(trimValue)
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @MaxLength(100)
  newPassword!: string;
}
