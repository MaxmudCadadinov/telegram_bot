import { Module } from '@nestjs/common';
import { StorefrontAccessController } from './storefront-access.controller';
import { StorefrontAccessService } from './storefront-access.service';

@Module({
  controllers: [StorefrontAccessController],
  providers: [StorefrontAccessService],
  exports: [StorefrontAccessService],
})
export class StorefrontAccessModule {}
