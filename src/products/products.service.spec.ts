import { BadRequestException } from '@nestjs/common';
import * as XLSX from 'xlsx';
import { ProductsService } from './products.service';

const headers = [
  'categoryRu',
  'categoryUz',
  'nameRu',
  'nameUz',
  'article',
  'price',
  'photo',
  'isActive',
];

function buildImportBuffer(rows: unknown[][]) {
  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);

  XLSX.utils.book_append_sheet(workbook, worksheet, 'Products');

  return XLSX.write(workbook, {
    bookType: 'xlsx',
    type: 'buffer',
  });
}

function createCategoryRepo(initialItems: Record<string, unknown>[] = []) {
  const data = initialItems.map((item) => ({ ...item }));
  let nextId =
    data.reduce((maxId, item) => Math.max(maxId, Number(item.id) || 0), 0) + 1;

  return {
    data,
    create(input: Record<string, unknown>) {
      return { ...input };
    },
    async findOne({ where }: { where: Record<string, unknown> }) {
      const found = data.find((item) =>
        Object.entries(where).every(([key, value]) => item[key] === value),
      );

      return found ? { ...found } : null;
    },
    async save(entity: Record<string, unknown>) {
      const record = { ...entity };

      if (!record.id) {
        record.id = nextId++;
      }

      data.push({ ...record });
      return { ...record };
    },
  };
}

function createProductRepo() {
  const data: Record<string, unknown>[] = [];
  let nextId = 1;

  return {
    data,
    async save(entity: Record<string, unknown>) {
      const record = {
        id: nextId++,
        ...entity,
      };

      data.push({ ...record });
      return { ...record };
    },
  };
}

function createService(initialCategories: Record<string, unknown>[] = []) {
  const productRepo = createProductRepo();
  const categoryRepo = createCategoryRepo(initialCategories);
  const service = new ProductsService(productRepo as any, categoryRepo as any);

  return {
    service,
    productRepo,
    categoryRepo,
  };
}

function createFile(rows: unknown[][]) {
  return {
    buffer: buildImportBuffer(rows),
  } as Express.Multer.File;
}

describe('ProductsService Excel import', () => {
  it('generates the expected Excel template headers', () => {
    const { service } = createService();
    const workbook = XLSX.read(service.getImportTemplateBuffer(), {
      type: 'buffer',
    });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const [actualHeaders] = XLSX.utils.sheet_to_json<string[]>(sheet, {
      header: 1,
    });

    expect(actualHeaders).toEqual(headers);
  });

  it('imports valid rows, skips blank rows, reuses existing categories, and creates new categories', async () => {
    const { service, productRepo, categoryRepo } = createService([
      {
        id: 10,
        nameRu: 'Existing category',
        nameUz: 'Existing uz',
        isVisibleOnSite: true,
      },
    ]);

    await expect(
      service.importFromExcel(
        createFile([
          [
            ' Existing category ',
            ' Existing uz ',
            ' Product one ',
            ' Mahsulot bir ',
            ' ART-1 ',
            125000,
            ' https://example.com/one.jpg ',
            true,
          ],
          ['', '', '', '', '', '', '', ''],
          [
            'New category',
            'New uz',
            'Product two',
            'Mahsulot ikki',
            'ART-2',
            '250000',
            'https://example.com/two.jpg',
            '0',
          ],
        ]),
      ),
    ).resolves.toEqual({ message: 'Import success' });

    expect(productRepo.data).toHaveLength(2);
    expect(categoryRepo.data).toHaveLength(2);
    expect(productRepo.data[0]).toMatchObject({
      nameRu: 'Product one',
      nameUz: 'Mahsulot bir',
      article: 'ART-1',
      price: 125000,
      photo: 'https://example.com/one.jpg',
      isActive: true,
      category: expect.objectContaining({ id: 10 }),
    });
    expect(productRepo.data[1]).toMatchObject({
      nameRu: 'Product two',
      article: 'ART-2',
      isActive: false,
      category: expect.objectContaining({
        nameRu: 'New category',
        nameUz: 'New uz',
        isVisibleOnSite: true,
      }),
    });
  });

  it('rejects rows with missing required fields before saving anything', async () => {
    const { service, productRepo, categoryRepo } = createService();

    await expect(
      service.importFromExcel(
        createFile([
          ['Category', 'Kategoriya', 'Product', 'Mahsulot', 'ART-1', 100, '', 1],
        ]),
      ),
    ).rejects.toThrow(BadRequestException);

    expect(productRepo.data).toHaveLength(0);
    expect(categoryRepo.data).toHaveLength(0);
  });

  it('rejects fractional prices because products store integer prices', async () => {
    const { service, productRepo, categoryRepo } = createService();

    await expect(
      service.importFromExcel(
        createFile([
          [
            'Category',
            'Kategoriya',
            'Product',
            'Mahsulot',
            'ART-1',
            100.5,
            'https://example.com/product.jpg',
            1,
          ],
        ]),
      ),
    ).rejects.toThrow(BadRequestException);

    expect(productRepo.data).toHaveLength(0);
    expect(categoryRepo.data).toHaveLength(0);
  });
});
