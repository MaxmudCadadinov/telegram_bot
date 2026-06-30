export type TranslatedNameInput = {
  nameRu?: string | null;
  nameUz?: string | null;
};

function cleanText(value?: string | null) {
  return typeof value === 'string' ? value.trim() : '';
}

export function normalizeTranslatedName(input: TranslatedNameInput) {
  const nameRu = cleanText(input.nameRu);
  const nameUz = cleanText(input.nameUz);

  return {
    nameRu,
    nameUz,
  };
}

export function mergeTranslatedName(
  current: TranslatedNameInput,
  patch: TranslatedNameInput,
) {
  return {
    nameRu:
      patch.nameRu !== undefined
        ? cleanText(patch.nameRu)
        : cleanText(current.nameRu),
    nameUz:
      patch.nameUz !== undefined
        ? cleanText(patch.nameUz)
        : cleanText(current.nameUz),
  };
}
