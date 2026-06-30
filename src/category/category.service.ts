import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  mergeTranslatedName,
  normalizeTranslatedName,
} from 'src/common/translated-name';
import { Repository } from 'typeorm';
import { ProductsService } from '../products/products.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { CategoryEntity } from './entity';

@Injectable()
export class CategoryService {
  constructor(
    @InjectRepository(CategoryEntity)
    private readonly categoryRepo: Repository<CategoryEntity>,
    private readonly productsService: ProductsService,
  ) {}

  private normalizeCategory(category: CategoryEntity | null) {
    if (!category) {
      return null;
    }

    const normalized = normalizeTranslatedName(category);
    category.nameRu = normalized.nameRu || null;
    category.nameUz = normalized.nameUz || null;
    return category;
  }

  private normalizeCategories(categories: CategoryEntity[]) {
    return categories.map((category) => this.normalizeCategory(category)!);
  }

  async create(dto: CreateCategoryDto) {
    const normalized = normalizeTranslatedName(dto);

    if (!normalized.nameRu || !normalized.nameUz) {
      throw new BadRequestException(
        'Нужно указать название категории на русском и узбекском',
      );
    }

    const category = this.categoryRepo.create({
      nameRu: normalized.nameRu,
      nameUz: normalized.nameUz,
    });

    return this.normalizeCategory(await this.categoryRepo.save(category));
  }

  async findAll() {
    const categories = await this.categoryRepo.find();
    return this.normalizeCategories(categories);
  }

  async findAllVisible() {
    const categories = await this.categoryRepo.find({
      where: { isVisibleOnSite: true },
    });
    return this.normalizeCategories(categories);
  }

  async findAllVisibleForAdmin() {
    const categories = await this.categoryRepo.find({
      where: { isVisibleOnSite: true },
    });
    return this.normalizeCategories(categories);
  }

  async findOne(id: number) {
    const category = await this.categoryRepo.findOne({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Категория не найдена');
    }

    return this.normalizeCategory(category);
  }

  async update(id: number, dto: UpdateCategoryDto) {
    const category = await this.categoryRepo.findOne({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Категория не найдена');
    }

    if (!category.isVisibleOnSite) {
      throw new BadRequestException(
        'Служебную категорию редактировать нельзя',
      );
    }

    const normalized = mergeTranslatedName(category, dto);

    if (!normalized.nameRu || !normalized.nameUz) {
      throw new BadRequestException(
        'Нужно указать название категории на русском и узбекском',
      );
    }

    await this.categoryRepo.update(id, {
      nameRu: normalized.nameRu,
      nameUz: normalized.nameUz,
    });

    return this.findOne(id);
  }

  async remove(id: number) {
    const category = await this.categoryRepo.findOne({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Категория не найдена');
    }

    if (!category.isVisibleOnSite) {
      throw new BadRequestException('Служебную категорию удалять нельзя');
    }

    await this.productsService.removeByCategory(id);
    return this.categoryRepo.delete({ id });
  }
}
