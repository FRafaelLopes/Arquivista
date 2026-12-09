import { describe, expect, it } from 'vitest';
import { MIN_PAGE_TEXT, pagesNeedingOcr } from '../lib/documents/ocr';

describe('pagesNeedingOcr', () => {
  it('marca as páginas vazias ou quase vazias, numeradas a partir de 1', () => {
    const texto = 'Edital de seleção 2026. As inscrições ficam abertas até março.';
    expect(texto.length).toBeGreaterThanOrEqual(MIN_PAGE_TEXT);
    expect(pagesNeedingOcr([texto, '', '12', texto])).toEqual([2, 3]);
  });

  it('não marca nada num PDF de texto', () => {
    expect(pagesNeedingOcr(['a'.repeat(MIN_PAGE_TEXT)])).toEqual([]);
  });
});
