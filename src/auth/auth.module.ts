import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminEntity } from 'src/users/adminEntity';
import { UsersModule } from 'src/users/users.module';
import { AdminAuthProtectionService } from './admin-auth-protection.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';

@Module({
  imports: [
    PassportModule,
    ConfigModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const accessTokenSecret = configService.get<string>(
          'ACCESS_TOKEN_SECRET',
        );

        if (!accessTokenSecret) {
          throw new Error('ACCESS_TOKEN_SECRET environment variable is required');
        }

        return {
          secret: accessTokenSecret,
          signOptions: { expiresIn: '15m' },
        };
      },
    }),
    TypeOrmModule.forFeature([AdminEntity]),
    UsersModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, AdminAuthProtectionService],
  exports: [AuthService, JwtModule, PassportModule],
})
export class AuthModule {}
