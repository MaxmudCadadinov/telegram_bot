const fs = require('node:fs');
const path = require('node:path');
const XLSX = require('xlsx');

const SUPPORTED_EXTENSIONS = new Set(['.xlsx', '.xls', '.csv']);
const NAME_HEADERS = ['name(ru-ru)', 'имя'];
const PRICE_HEADERS = ['price', 'базовая цена', 'акционная цена', 'цена распродажи'];

function printUsage() {
  console.log(`
Usage:
  node scripts/find-product-prices.js --root "<folder>" --name "<exact product name>"
  node scripts/find-product-prices.js --root "<folder>" --names-file "<txt file>"
  node scripts/find-product-prices.js --root "<folder>" --name "<name 1>" --name "<name 2>" --json

Options:
  --root        Root folder with Excel/CSV files. Required.
  --name        Exact product name to search. Can be repeated.
  --names-file  Text file with one product name per line.
  --json        Print result as JSON.
  --help        Show this help.
`);
}

function normalizeText(value) {
  return String(value ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isSupportedFile(filePath) {
  return SUPPORTED_EXTENSIONS.has(path.extname(filePath).toLowerCase());
}

function collectFiles(rootDir) {
  const queue = [rootDir];
  const files = [];

  while (queue.length > 0) {
    const current = queue.shift();
    const entries = fs.readdirSync(current, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        queue.push(fullPath);
        continue;
      }

      if (!entry.isFile()) {
        continue;
      }

      if (entry.name.startsWith('~$')) {
        continue;
      }

      if (isSupportedFile(fullPath)) {
        files.push(fullPath);
      }
    }
  }

  return files.sort((left, right) => left.localeCompare(right, 'ru'));
}

function getHeaderMap(row) {
  const map = new Map();
  for (const key of Object.keys(row)) {
    const normalizedKey = normalizeText(key).toLowerCase();
    if (normalizedKey) {
      map.set(normalizedKey, key);
    }
  }
  return map;
}

function resolveHeader(headerMap, candidates) {
  for (const candidate of candidates) {
    const exact = headerMap.get(candidate);
    if (exact) {
      return exact;
    }
  }
  return null;
}

function readRows(filePath, sheetName) {
  const workbook = XLSX.readFile(filePath, {
    cellDates: true,
    raw: false,
  });
  const worksheet = workbook.Sheets[sheetName];
  return XLSX.utils.sheet_to_json(worksheet, {
    defval: '',
    raw: false,
  });
}

function formatPrice(value) {
  const normalized = normalizeText(value);
  if (!normalized) {
    return '';
  }

  const numeric = Number(String(normalized).replace(/\s+/g, '').replace(',', '.'));
  if (Number.isFinite(numeric)) {
    return numeric;
  }

  return normalized;
}

function buildSearchMap(names) {
  const searchMap = new Map();
  for (const name of names) {
    const normalized = normalizeText(name);
    if (normalized) {
      searchMap.set(normalized, name);
    }
  }
  return searchMap;
}

function parseArgs(argv) {
  const args = {
    names: [],
    json: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === '--help' || token === '-h') {
      args.help = true;
      continue;
    }

    if (token === '--json') {
      args.json = true;
      continue;
    }

    if (token === '--root') {
      args.root = argv[index + 1];
      index += 1;
      continue;
    }

    if (token === '--name') {
      args.names.push(argv[index + 1]);
      index += 1;
      continue;
    }

    if (token === '--names-file') {
      args.namesFile = argv[index + 1];
      index += 1;
      continue;
    }

    throw new Error(`Unknown argument: ${token}`);
  }

  return args;
}

function loadNames(args) {
  const names = [...args.names];

  if (args.namesFile) {
    const content = fs.readFileSync(args.namesFile, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      const normalized = normalizeText(line);
      if (normalized) {
        names.push(normalized);
      }
    }
  }

  return names;
}

function searchProducts(rootDir, productNames) {
  const files = collectFiles(rootDir);
  const wantedNames = buildSearchMap(productNames);
  const matches = [];
  const notFound = new Set([...wantedNames.keys()]);
  const warnings = [];

  for (const filePath of files) {
    let workbook;
    try {
      workbook = XLSX.readFile(filePath, {
        cellDates: true,
        raw: false,
      });
    } catch (error) {
      warnings.push({
        file: filePath,
        reason: error.message,
      });
      continue;
    }

    for (const sheetName of workbook.SheetNames) {
      const worksheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(worksheet, {
        defval: '',
        raw: false,
      });

      if (rows.length === 0) {
        continue;
      }

      const headerMap = getHeaderMap(rows[0]);
      const nameHeader = resolveHeader(headerMap, NAME_HEADERS);
      const priceHeader = resolveHeader(headerMap, PRICE_HEADERS);

      if (!nameHeader || !priceHeader) {
        continue;
      }

      for (const row of rows) {
        const fileName = normalizeText(row[nameHeader]);
        if (!fileName || !wantedNames.has(fileName)) {
          continue;
        }

        matches.push({
          query: wantedNames.get(fileName),
          name: fileName,
          price: formatPrice(row[priceHeader]),
          priceColumn: priceHeader,
          file: filePath,
          sheet: sheetName,
        });
        notFound.delete(fileName);
      }
    }
  }

  return {
    scannedFiles: files.length,
    matches,
    notFound: [...notFound].map((name) => wantedNames.get(name)),
    warnings,
  };
}

function printTable(result, rootDir) {
  if (result.matches.length === 0) {
    console.log('No matches found.');
  } else {
    const printable = result.matches.map((item) => ({
      query: item.query,
      name: item.name,
      price: item.price,
      priceColumn: item.priceColumn,
      file: path.relative(rootDir, item.file),
      sheet: item.sheet,
    }));
    console.table(printable);
  }

  if (result.notFound.length > 0) {
    console.log('\nNot found:');
    for (const name of result.notFound) {
      console.log(`- ${name}`);
    }
  }

  if (result.warnings.length > 0) {
    console.log(`\nWarnings (${result.warnings.length}):`);
    for (const warning of result.warnings.slice(0, 20)) {
      console.log(`- ${path.relative(rootDir, warning.file)} -> ${warning.reason}`);
    }
    if (result.warnings.length > 20) {
      console.log(`- ... and ${result.warnings.length - 20} more`);
    }
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printUsage();
    return;
  }

  const names = loadNames(args);
  if (!args.root || names.length === 0) {
    printUsage();
    process.exitCode = 1;
    return;
  }

  const rootDir = path.resolve(args.root);
  if (!fs.existsSync(rootDir) || !fs.statSync(rootDir).isDirectory()) {
    throw new Error(`Root folder not found: ${rootDir}`);
  }

  const result = searchProducts(rootDir, names);
  if (args.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  console.log(`Scanned files: ${result.scannedFiles}`);
  printTable(result, rootDir);
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
