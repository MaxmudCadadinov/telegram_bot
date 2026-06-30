import { Module } from '@nestjs/common';
import { AdminService } from './users.service';
import { UsersController } from './users.controller';
import { AdminEntity } from './adminEntity';
import { TypeOrmModule } from '@nestjs/typeorm/dist/typeorm.module';

@Module({
  imports: [TypeOrmModule.forFeature([AdminEntity])],
  controllers: [UsersController],
  providers: [AdminService],
  exports: [AdminService],
})
export class UsersModule {}
