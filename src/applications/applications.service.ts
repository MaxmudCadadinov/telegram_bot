import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, MoreThanOrEqual, Repository } from 'typeorm';
import { ApplicationEntity } from './application.entity';
import { ProductEntity } from 'src/products/entity';
import { CreateApplicationDto} from './create-application.dto';
import { UpdateApplicationDto } from './update-application.dto';
import { OrderStatus } from './enums';

@Injectable()
export class ApplicationsService {
  constructor(
    @InjectRepository(ApplicationEntity)
    private readonly appRepo: Repository<ApplicationEntity>,

    @InjectRepository(ProductEntity)
    private readonly productRepo: Repository<ProductEntity>,
  ) {}

  async create(dto: CreateApplicationDto) {
    const product = await this.productRepo.findOne({
      where: { id: dto.productId },
    });

    if (!product) {
      throw new NotFoundException('Товар не найден');
    }

    const fortyFiveMinutesAgo = new Date(Date.now() - 45 * 60 * 1000);

    const existing = await this.appRepo.findOne({
      where: {
        telegramId: dto.telegramId,
        product: { id: dto.productId },
        createdAt: MoreThan(fortyFiveMinutesAgo),
      },
      order: {
        createdAt: 'DESC',
      },
    });

    if (existing) {
      throw new BadRequestException(
        'Вы уже оставляли заявку на этот товар. Повторно можно через 45 минут.',
      );
    }

    const application = this.appRepo.create({
      product,
      telegramId: dto.telegramId,
      telegramUsername: dto.telegramUsername ?? null,
      telegramFirstName: dto.telegramFirstName ?? null,
      telegramLastName: dto.telegramLastName ?? null,
      comment: dto.comment ?? null,
      status: OrderStatus.NEW,
      telephone: dto.telephone,
    });

    return this.appRepo.save(application);
  }

  private getPeriodStartDate(period?: string) {
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      0,
      0,
      0,
      0,
    );

    if (period === 'today') {
      return startOfToday;
    }

    if (period === '3days') {
      return new Date(startOfToday.getTime() - 2 * 24 * 60 * 60 * 1000);
    }

    if (period === '7days') {
      return new Date(startOfToday.getTime() - 6 * 24 * 60 * 60 * 1000);
    }

    return null;
  }

  async findAll(page = 1, limit = 20, period?: string) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(500, Math.max(1, limit));
    const periodStartDate = this.getPeriodStartDate(period);

    const [items, total] = await this.appRepo.findAndCount({
      where: periodStartDate
        ? {
            createdAt: MoreThanOrEqual(periodStartDate),
          }
        : undefined,
      order: { createdAt: 'DESC' },
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
    });

    return {
      items,
      meta: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: total ? Math.ceil(total / safeLimit) : 0,
      },
    };
  }

  async findOne(id: number) {
    const application = await this.appRepo.findOne({
      where: { id },
    });

    if (!application) {
      throw new NotFoundException('Заявка не найдена');
    }

    return application;
  }

  async update(id: number, dto: UpdateApplicationDto) {
    const application = await this.findOne(id);

    if (dto.status !== undefined) application.status = dto.status;
    if (dto.comment !== undefined) application.comment = dto.comment;

    return this.appRepo.save(application);
  }

  async remove(id: number) {
    const application = await this.findOne(id);
    return this.appRepo.remove(application);
  }
}
