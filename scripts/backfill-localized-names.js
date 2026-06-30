const fs = require('fs');
const mysql = require('mysql2/promise');

function readEnv(file) {
  const env = {};

  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line || line.trim().startsWith('#')) {
      continue;
    }

    const separatorIndex = line.indexOf('=');
    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1).trim();
    env[key] = value;
  }

  return env;
}

const categoryUpdates = [
  {
    id: 1,
    name: 'Сэндвич-панели',
    nameRu: 'Сэндвич-панели',
    nameUz: 'Sendvich panellar',
  },
  {
    id: 2,
    name: 'Кровельные сэндвич-панели',
    nameRu: 'Кровельные сэндвич-панели',
    nameUz: 'Tom uchun sendvich panellar',
  },
  {
    id: 3,
    name: 'Профнастил',
    nameRu: 'Профнастил',
    nameUz: 'Profnastil',
  },
  {
    id: 4,
    name: 'Металлочерепица',
    nameRu: 'Металлочерепица',
    nameUz: 'Metallocherepitsa',
  },
  {
    id: 7,
    name: 'Удаленные товары',
    nameRu: 'Удаленные товары',
    nameUz: "O'chirilgan mahsulotlar",
  },
  {
    id: 8,
    name: 'Крепеж',
    nameRu: 'Крепеж',
    nameUz: 'Mahkamlagichlar',
  },
];

const productUpdates = [
  {
    id: 3,
    name: 'Сэндвич-панель ППУ',
    nameRu: 'Сэндвич-панель ППУ',
    nameUz: 'PPU sendvich paneli',
  },
  {
    id: 4,
    name: 'Сэндвич-панель MIN',
    nameRu: 'Сэндвич-панель MIN',
    nameUz: 'MIN sendvich paneli',
  },
  {
    id: 5,
    name: 'Арочный профнастил самонесущий окрашенный Н60-0.5, цена за м2',
    nameRu: 'Арочный профнастил самонесущий окрашенный Н60-0.5, цена за м2',
    nameUz:
      "Rangli o'zini tutib turuvchi arkasimon profnastil Н60-0.5, narxi m2 uchun",
  },
  {
    id: 7,
    name: 'Арочный профнастил самонесущий окрашенный Н60-0.9, цена за м2',
    nameRu: 'Арочный профнастил самонесущий окрашенный Н60-0.9, цена за м2',
    nameUz:
      "Rangli o'zini tutib turuvchi arkasimon profnastil Н60-0.9, narxi m2 uchun",
  },
  {
    id: 8,
    name: 'Арочный профнастил самонесущий окрашенный Н60-0.7, цена за м2',
    nameRu: 'Арочный профнастил самонесущий окрашенный Н60-0.7, цена за м2',
    nameUz:
      "Rangli o'zini tutib turuvchi arkasimon profnastil Н60-0.7, narxi m2 uchun",
  },
  {
    id: 12,
    name: 'Арочный профнастил самонесущий окрашенный Н60-0.9, цена за м2',
    nameRu: 'Арочный профнастил самонесущий окрашенный Н60-0.9, цена за м2',
    nameUz:
      "Rangli o'zini tutib turuvchi arkasimon profnastil Н60-0.9, narxi m2 uchun",
  },
  {
    id: 13,
    name: 'Арочный профнастил самонесущий окрашенный Н60-0.7, цена за м2',
    nameRu: 'Арочный профнастил самонесущий окрашенный Н60-0.7, цена за м2',
    nameUz:
      "Rangli o'zini tutib turuvchi arkasimon profnastil Н60-0.7, narxi m2 uchun",
  },
  {
    id: 14,
    name: 'Сэндвич-панель MIN',
    nameRu: 'Сэндвич-панель MIN',
    nameUz: 'MIN sendvich paneli',
  },
  {
    id: 15,
    name: 'Арочный профнастил самонесущий окрашенный Н60-0.5, цена за м2',
    nameRu: 'Арочный профнастил самонесущий окрашенный Н60-0.5, цена за м2',
    nameUz:
      "Rangli o'zini tutib turuvchi arkasimon profnastil Н60-0.5, narxi m2 uchun",
  },
  {
    id: 18,
    name: 'Арочный профнастил самонесущий окрашенный Н60-0.7, цена за м2',
    nameRu: 'Арочный профнастил самонесущий окрашенный Н60-0.7, цена за м2',
    nameUz:
      "Rangli o'zini tutib turuvchi arkasimon profnastil Н60-0.7, narxi m2 uchun",
  },
  {
    id: 21,
    name: 'Арочный окрашенный Н60-0.8, цена за пог. м',
    nameRu: 'Арочный окрашенный Н60-0.8, цена за пог. м',
    nameUz: "Rangli arkasimon Н60-0.8, narxi pog. m uchun",
  },
  {
    id: 22,
    name: 'Арочный окрашенный Н60-0.9, цена за м2',
    nameRu: 'Арочный окрашенный Н60-0.9, цена за м2',
    nameUz: "Rangli arkasimon Н60-0.9, narxi m2 uchun",
  },
  {
    id: 23,
    name: 'Арочный самонесущий окрашенный Н60-0.7, цена за м2',
    nameRu: 'Арочный самонесущий окрашенный Н60-0.7, цена за м2',
    nameUz: "Rangli o'zini tutib turuvchi arkasimon Н60-0.7, narxi m2 uchun",
  },
  {
    id: 24,
    name: 'Сэндвич-панель MIN 1231',
    nameRu: 'Сэндвич-панель MIN 1231',
    nameUz: 'MIN 1231 sendvich paneli',
  },
  {
    id: 25,
    name: 'Сварная арматурная сетка 10x100x100 А500С',
    nameRu: 'Сварная арматурная сетка 10x100x100 А500С',
    nameUz: 'Payvandlangan armatura setkasi 10x100x100 А500С',
  },
  {
    id: 26,
    name: 'Нержавеющая проволока 0,3 мм, 12Х18Н10Т',
    nameRu: 'Нержавеющая проволока 0,3 мм, 12Х18Н10Т',
    nameUz: 'Zanglamaydigan sim 0,3 mm, 12Х18Н10Т',
  },
  {
    id: 27,
    name: 'Стеновая сэндвич-панель 0.5/0.5, толщина 100 мм, ширина 1190 мм',
    nameRu: 'Стеновая сэндвич-панель 0.5/0.5, толщина 100 мм, ширина 1190 мм',
    nameUz: 'Devorbop sendvich panel 0.5/0.5, qalinligi 100 mm, eni 1190 mm',
  },
];

async function main() {
  const env = readEnv('.env');
  const connection = await mysql.createConnection({
    host: env.DB_HOST || env.MYSQLHOST || 'localhost',
    port: Number(env.DB_PORT || env.MYSQLPORT || 3306),
    user: env.DB_USERNAME || env.MYSQLUSER || 'root',
    password: env.DB_PASSWORD || env.MYSQLPASSWORD || '5588',
    database: env.DB_DATABASE || env.MYSQLDATABASE || 'sendvich_base',
    charset: 'utf8mb4',
  });

  await connection.beginTransaction();

  try {
    for (const item of categoryUpdates) {
      await connection.execute(
        'UPDATE category SET name_ru = ?, name_uz = ? WHERE id = ?',
        [item.nameRu, item.nameUz, item.id],
      );
    }

    for (const item of productUpdates) {
      await connection.execute(
        'UPDATE products SET name_ru = ?, name_uz = ? WHERE id = ?',
        [item.nameRu, item.nameUz, item.id],
      );
    }

    await connection.commit();
    console.log(
      JSON.stringify({
        updatedCategories: categoryUpdates.length,
        updatedProducts: productUpdates.length,
      }),
    );
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
