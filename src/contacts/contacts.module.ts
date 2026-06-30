import { Module } from '@nestjs/common';
import { ContactsService } from './contacts.service';
import { ContactsController } from './contacts.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Contact } from './entity';

@Module({
  controllers: [ContactsController],
  providers: [ContactsService],
  exports: [ContactsService],
  imports: [TypeOrmModule.forFeature([Contact])],
})
export class ContactsModule {}
