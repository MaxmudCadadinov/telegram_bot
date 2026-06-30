import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ExchangeStorefrontSessionDto } from './dto/exchange-storefront-session.dto';
import { StorefrontAccessService } from './storefront-access.service';

@Controller()
export class StorefrontAccessController {
  constructor(
    private readonly storefrontAccessService: StorefrontAccessService,
  ) {}

  @Get('__tg_entry__/:token')
  serveBootstrap(@Param('token') token: string, @Res() res: Response) {
    const preview = this.storefrontAccessService.previewEntryToken(token);

    if (!preview) {
      throw new NotFoundException();
    }

    this.storefrontAccessService.applyEntryHeaders(res);
    return res
      .status(200)
      .type('html')
      .send(this.storefrontAccessService.renderBootstrapPage(token));
  }

  @Post('__tg_entry__/session')
  exchange(
    @Req() req: Request,
    @Body() dto: ExchangeStorefrontSessionDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const session = this.storefrontAccessService.exchangeEntryTokenForSession(
      req,
      dto.token,
      dto.initData,
    );

    if (!session) {
      throw new NotFoundException();
    }

    this.storefrontAccessService.applyProtectedHeaders(res);
    this.storefrontAccessService.setStorefrontSessionCookie(
      res,
      session.sessionToken,
    );

    return {
      redirect: session.redirectPath,
    };
  }
}
