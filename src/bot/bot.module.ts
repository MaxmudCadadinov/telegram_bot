import { Module } from '@nestjs/common';
import { CategoryModule } from '../category/category.module';
import { ContactsModule } from 'src/contacts/contacts.module';
import { ProductsModule } from 'src/products/products.module';
import { StorefrontAccessModule } from 'src/storefront-access/storefront-access.module';
import { BotService } from './bot.service';

@Module({
  imports: [CategoryModule, ProductsModule, ContactsModule, StorefrontAccessModule],
  providers: [BotService],
})
export class BotModule {}
