import { describe, expect, it } from 'vitest';
import { chunkPages, splitText } from '../lib/documents/chunker';

const options = { size: 100, overlap: 20 };

// Texto com palavras numeradas, para conferir que nenhuma se perde ou é cortada.
function words(count: number): string {
  return Array.from({ length: count }, (_, i) => `palavra${i}`).join(' ');
}

describe('splitText', () => {
  it('devolve o texto inteiro quando ele cabe em um trecho', () => {
    expect(splitText('Texto curto.', options)).toEqual(['Texto curto.']);
  });

  it('devolve lista vazia para texto vazio ou só com espaços', () => {
    expect(splitText('   ', options)).toEqual([]);
  });

  it('nenhum trecho passa do tamanho máximo', () => {
    const pieces = splitText(words(200), options);

    expect(pieces.length).toBeGreaterThan(1);
    for (const piece of pieces) expect(piece.length).toBeLessThanOrEqual(options.size);
  });

  it('não corta palavras no meio', () => {
    const pieces = splitText(words(200), options);

    for (const piece of pieces) {
      for (const word of piece.split(' ')) expect(word).toMatch(/^palavra\d+$/);
    }
  });

  it('o começo de cada trecho repete o fim do anterior', () => {
    const pieces = splitText(words(200), options);

    for (let i = 1; i < pieces.length; i++) {
      const firstWord = pieces[i].split(' ')[0];
      const previous = pieces[i - 1];
      expect(previous).toContain(firstWord);
      // a parte repetida fica perto do tamanho da sobreposição
      const repeated = previous.slice(previous.indexOf(firstWord));
      expect(repeated.length).toBeGreaterThan(0);
      expect(repeated.length).toBeLessThanOrEqual(options.overlap);
    }
  });

  it('nenhuma palavra do texto original se perde', () => {
    const text = words(200);
    const joined = new Set(splitText(text, options).flatMap((piece) => piece.split(' ')));

    for (const word of text.split(' ')) expect(joined).toContain(word);
  });

  it('corta mesmo assim uma "palavra" maior que o trecho, sem travar', () => {
    const pieces = splitText('a'.repeat(250), options);

    expect(pieces.join('').length).toBeGreaterThanOrEqual(250);
    for (const piece of pieces) expect(piece.length).toBeLessThanOrEqual(options.size);
  });

  it('recusa sobreposição maior ou igual ao tamanho', () => {
    expect(() => splitText('qualquer', { size: 10, overlap: 10 })).toThrow();
  });
});

describe('chunkPages', () => {
  it('mantém o número da página de cada trecho', () => {
    const chunks = chunkPages(
      [
        { page: 1, text: words(30) },
        { page: 3, text: 'Só um trecho.' },
      ],
      options,
    );

    expect(chunks.filter((c) => c.page === 1).length).toBeGreaterThan(1);
    expect(chunks.at(-1)).toEqual({ page: 3, content: 'Só um trecho.' });
  });
});
