import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CategoryEntity } from 'src/category/entity';
import {
  mergeTranslatedName,
  normalizeTranslatedName,
} from 'src/common/translated-name';
import { Repository } from 'typeorm';
import * as XLSX from 'xlsx';
import { CreateProductDto } from './dto';
import { ProductEntity } from './entity';
import { UpdateProductDto } from './update';
import { In } from 'typeorm';

type ImportRow = {
  categoryRu?: string;
  categoryUz?: string;
  nameRu?: string;
  nameUz?: string;
  article?: string;
  price?: number | string;
  photo?: string;
  isActive?: boolean | string | number;
};

type ValidatedImportRow = {
  rowNumber: number;
  categoryRu: string;
  categoryUz: string;
  nameRu: string;
  nameUz: string;
  article: string;
  price: number;
  photo: string;
  isActive: boolean;
};

const REQUIRED_IMPORT_FIELDS: Array<keyof ImportRow> = [
  'categoryRu',
  'categoryUz',
  'nameRu',
  'nameUz',
  'article',
  'price',
  'photo',
  'isActive',
];

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(ProductEntity)
    private readonly repo: Repository<ProductEntity>,
    @InjectRepository(CategoryEntity)
    private readonly categoryRepo: Repository<CategoryEntity>,
  ) {}

  private normalizeCategory(category: CategoryEntity) {
    const normalized = normalizeTranslatedName(category);
    category.nameRu = normalized.nameRu || null;
    category.nameUz = normalized.nameUz || null;
    return category;
  }

  private normalizeProduct(product: ProductEntity) {
    const normalized = normalizeTranslatedName(product);
    product.nameRu = normalized.nameRu || null;
    product.nameUz = normalized.nameUz || null;

    if (product.category) {
      this.normalizeCategory(product.category);
    }

    return product;
  }

  private normalizeProducts(products: ProductEntity[]) {
    return products.map((product) => this.normalizeProduct(product));
  }

  private isEmptyImportValue(value: unknown) {
    if (value === null || value === undefined) {
      return true;
    }

    if (typeof value === 'string') {
      return !value.trim();
    }

    return false;
  }

  private isCompletelyEmptyImportRow(row: ImportRow) {
    return REQUIRED_IMPORT_FIELDS.every((field) =>
      this.isEmptyImportValue(row[field]),
    );
  }

  private parseRequiredImportBoolean(value: unknown, rowNumber: number) {
    if (typeof value === 'boolean') {
      return value;
    }

    const normalized = String(value).trim().toLowerCase();

    if (normalized === 'true' || normalized === '1') {
      return true;
    }

    if (normalized === 'false' || normalized === '0') {
      return false;
    }

    throw new BadRequestException(
      `Строка ${rowNumber}: поле isActive должно быть true, false, 1 или 0`,
    );
  }

  private validateImportRows(rows: ImportRow[]) {
    const validatedRows: ValidatedImportRow[] = [];

    rows.forEach((row, index) => {
      const rowNumber = index + 2;

      if (this.isCompletelyEmptyImportRow(row)) {
        return;
      }

      const missingFields = REQUIRED_IMPORT_FIELDS.filter((field) =>
        this.isEmptyImportValue(row[field]),
      );

      if (missingFields.length) {
        throw new BadRequestException(
          `Строка ${rowNumber}: заполните все поля. Пустые колонки: ${missingFields.join(', ')}`,
        );
      }

      const normalizedCategoryName = normalizeTranslatedName({
        nameRu: row.categoryRu,
        nameUz: row.categoryUz,
      });
      const normalizedProductName = normalizeTranslatedName({
        nameRu: row.nameRu,
        nameUz: row.nameUz,
      });
      const article = String(row.article).trim();
      const photo = String(row.photo).trim();
      const price = Number(row.price);

      if (!normalizedCategoryName.nameRu || !normalizedCategoryName.nameUz) {
        throw new BadRequestException(
          `Строка ${rowNumber}: categoryRu и categoryUz не должны быть пустыми`,
        );
      }

      if (!normalizedProductName.nameRu || !normalizedProductName.nameUz) {
        throw new BadRequestException(
          `Строка ${rowNumber}: nameRu и nameUz не должны быть пустыми`,
        );
      }

      if (!article) {
        throw new BadRequestException(
          `Строка ${rowNumber}: поле article не должно быть пустым`,
        );
      }

      if (!photo) {
        throw new BadRequestException(
          `Строка ${rowNumber}: поле photo не должно быть пустым`,
        );
      }

      if (!Number.isFinite(price) || !Number.isInteger(price) || price < 0) {
        throw new BadRequestException(
          `Строка ${rowNumber}: поле price должно быть целым числом больше или равно 0`,
        );
      }

      validatedRows.push({
        rowNumber,
        categoryRu: normalizedCategoryName.nameRu,
        categoryUz: normalizedCategoryName.nameUz,
        nameRu: normalizedProductName.nameRu,
        nameUz: normalizedProductName.nameUz,
        article,
        price,
        photo,
        isActive: this.parseRequiredImportBoolean(row.isActive, rowNumber),
      });
    });

    if (!validatedRows.length) {
      throw new BadRequestException('Excel-файл не содержит товаров для импорта');
    }

    return validatedRows;
  }

  private async findArchiveCategory() {
    const archiveCategory = await this.categoryRepo.findOne({
      where: { id: 7, isVisibleOnSite: false },
    });

    if (!archiveCategory) {
      throw new NotFoundException('Специальная категория не найдена');
    }

    return this.normalizeCategory(archiveCategory);
  }

  private async findVisibleCategoryByUzName(input: {
    nameUz?: string;
  }) {
    const normalizedNameUz =
      typeof input.nameUz === 'string' ? input.nameUz.trim() : '';

    if (!normalizedNameUz) {
      return null;
    }

    const category = await this.categoryRepo.findOne({
      where: {
        nameUz: normalizedNameUz,
        isVisibleOnSite: true,
      },
    });

    return category ? this.normalizeCategory(category) : null;
  }

  async create(dto: CreateProductDto) {
    if (!dto.article || !dto.article.trim()) {
      throw new BadRequestException('Артикул не должен быть пустым');
    }

     const existingProduct = await this.repo.findOne({
    where: {
      article: dto.article.trim(),
    },
  });
   if (existingProduct) {
    throw new BadRequestException(
      'Товар с таким артикулом уже существует',
    );
  }
    const normalizedProductName = normalizeTranslatedName(dto);

    if (!normalizedProductName.nameRu || !normalizedProductName.nameUz) {
      throw new BadRequestException(
        'Нужно указать название товара на русском и узбекском',
      );
    }

    const category = await this.categoryRepo.findOne({
      where: { id: dto.categoryId },
    });

    if (!category) {
      throw new NotFoundException('Категория не найдена');
    }

    const product = this.repo.create({
      nameRu: normalizedProductName.nameRu,
      nameUz: normalizedProductName.nameUz,
      photo: dto.photo,
      price: dto.price,
      isActive: dto.isActive,
      category,
      article: dto.article,
    });

    return this.normalizeProduct(await this.repo.save(product));
  }

  async findAll(page = 1, limit = 20) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));

    const [items, total] = await this.repo.findAndCount({
      relations: {
        category: true,
      },
      order: { id: 'DESC' },
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
    });

    return {
      items: this.normalizeProducts(items),
      meta: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: total ? Math.ceil(total / safeLimit) : 0,
      },
    };
  }

  async findOne(id: number) {
    const product = await this.repo.findOne({
      where: { id },
      relations: {
        category: true,
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return this.normalizeProduct(product);
  }

  async update(id: number, dto: UpdateProductDto) {
    const product = await this.findOne(id);

    if (dto.nameRu !== undefined || dto.nameUz !== undefined) {
      const normalizedProductName = mergeTranslatedName(product, dto);

      if (!normalizedProductName.nameRu || !normalizedProductName.nameUz) {
        throw new BadRequestException(
          'Нужно указать название товара на русском и узбекском',
        );
      }

      product.nameRu = normalizedProductName.nameRu;
      product.nameUz = normalizedProductName.nameUz;
    }

    if (dto.photo !== undefined) product.photo = dto.photo;
    if (dto.price !== undefined) product.price = dto.price;
    if (dto.article !== undefined) product.article = dto.article;
    if (dto.isActive !== undefined) product.isActive = dto.isActive;

    if (dto.categoryId !== undefined) {
      const category = await this.categoryRepo.findOne({
        where: { id: dto.categoryId },
      });

      if (!category) {
        throw new NotFoundException('Категория не найдена');
      }

      product.category = category;
    }

    return this.normalizeProduct(await this.repo.save(product));
  }

  async remove(id: number) {
    const product = await this.findOne(id);
    const archiveCategory = await this.findArchiveCategory();

    product.isActive = false;
    product.category = archiveCategory;

    return this.repo.save(product);
  }

  async findByCategory(categoryId: number) {
    const products = await this.repo.find({
      where: {
        category: { id: categoryId },
        isActive: true,
      },
      relations: {
        category: true,
      },
    });

    return this.normalizeProducts(products);
  }

  async findAllPublic() {
    const products = await this.repo.find({
      where: {
        isActive: true,
        category: {
          isVisibleOnSite: true,
        },
      },
      relations: {
        category: true,
      },
      order: { id: 'DESC' },
    });

    return this.normalizeProducts(products);
  }

  async removeByCategory(categoryId: number) {
    const archiveCategory = await this.findArchiveCategory();
    const products = await this.repo.find({
      where: {
        category: { id: categoryId },
      },
      relations: {
        category: true,
      },
    });

    if (!products.length) {
      return;
    }

    for (const product of products) {
      product.isActive = false;
      product.category = archiveCategory;
    }

    await this.repo.save(products);
  }

  async importFromExcel(file: Express.Multer.File) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('Файл Excel не загружен');
    }

    const workbook = XLSX.read(file.buffer, { type: 'buffer' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json<ImportRow>(sheet, {
      defval: '',
    });

    const validatedRows = this.validateImportRows(data);
    

// Получаем все артикулы из Excel
const articles = validatedRows.map((item) => item.article);

// Ищем товары с такими артикулами в базе
const existingProducts = await this.repo.find({
  where: {
    article: In(articles),
  },
});

// Если нашли совпадения — прерываем импорт
if (existingProducts.length > 0) {
  const existingArticles = existingProducts.map((p) => p.article).join(', ');

  throw new BadRequestException(
    `Следующие артикулы уже существуют: ${existingArticles}`,
  );
}

    for (const item of validatedRows) {
      let category = await this.findVisibleCategoryByUzName({
        nameUz: item.categoryUz,
      });

      if (!category) {
        category = this.normalizeCategory(
          await this.categoryRepo.save(
            this.categoryRepo.create({
              nameRu: item.categoryRu,
              nameUz: item.categoryUz,
              isVisibleOnSite: true,
            }),
          ),
        );
      }

      await this.repo.save({
        nameRu: item.nameRu,
        nameUz: item.nameUz,
        article: item.article,
        price: item.price,
        photo: item.photo,
        isActive: item.isActive,
        category,
      });
    }

    return { message: 'Import success' };
  }

  getImportTemplateBuffer() {
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.aoa_to_sheet([
      [
        'categoryRu',
        'categoryUz',
        'nameRu',
        'nameUz',
        'article',
        'price',
        'photo',
        'isActive',
      ],
    ]);

    worksheet['!cols'] = [
      { wch: 24 },
      { wch: 24 },
      { wch: 28 },
      { wch: 28 },
      { wch: 18 },
      { wch: 12 },
      { wch: 36 },
      { wch: 12 },
    ];

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Products');

    return XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'buffer',
    });
  }
}
