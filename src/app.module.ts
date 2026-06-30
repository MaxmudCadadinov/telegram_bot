import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApplicationEntity } from './applications/application.entity';
import { ApplicationsModule } from './applications/applications.module';
import { AuthModule } from './auth/auth.module';
import { BotModule } from './bot/bot.module';
import { CategoryModule } from './category/category.module';
import { CategoryEntity } from './category/entity';
import { ProductEntity } from './products/entity';
import { ProductsModule } from './products/products.module';
import { AdminEntity } from './users/adminEntity';
import { UsersModule } from './users/users.module';
import { ContactsModule } from './contacts/contacts.module';
import { Contact } from './contacts/entity';
import { StorefrontAccessModule } from './storefront-access/storefront-access.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const databaseUrl =
          configService.get<string>('DATABASE_URL') ||
          configService.get<string>('MYSQL_URL');
        const nodeEnv = configService.get<string>('NODE_ENV');
        const synchronizeValue = configService.get<string>('DB_SYNCHRONIZE');
        const isProduction = nodeEnv === 'production';
        const synchronize =
          synchronizeValue !== undefined
            ? synchronizeValue === 'true'
            : !isProduction;

        const sharedConfig = {
          type: 'mysql' as const,
          entities: [
            CategoryEntity,
            ProductEntity,
            AdminEntity,
            ApplicationEntity,
            Contact
          ],
          synchronize,
        };

        if (databaseUrl) {
          return {
            ...sharedConfig,
            url: databaseUrl,
          };
        }

        return {
          ...sharedConfig,
          host:
            configService.get<string>('DB_HOST') ||
            configService.get<string>('MYSQLHOST') ||
            'localhost',
          port: Number(
            configService.get<string>('DB_PORT') ||
              configService.get<string>('MYSQLPORT') ||
              '3306',
          ),
          username:
            configService.get<string>('DB_USERNAME') ||
            configService.get<string>('MYSQLUSER') ||
            'root',
          password:
            configService.get<string>('DB_PASSWORD') ||
            configService.get<string>('MYSQLPASSWORD') ||
            '5588',
          database:
            configService.get<string>('DB_DATABASE') ||
            configService.get<string>('MYSQLDATABASE') ||
            'sendvich_base',
        };
      },
    }),
    CategoryModule,
    BotModule,
    ProductsModule,
    UsersModule,
    AuthModule,
    ApplicationsModule,
    ContactsModule,
    StorefrontAccessModule,
  ],
})
export class AppModule {}
