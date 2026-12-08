import Image from 'next/image';
import { Workspace } from '@/components/Workspace';

// Tela principal: cabeçalho com a logo e a área de trabalho (documentos + chat).
export default function Home() {
  return (
    <>
      <header className="mx-auto flex w-full max-w-6xl items-center gap-4 px-4 py-5">
        {/* Logo preta no tema claro, branca no tema escuro */}
        <Image
          src="/brand/arquivista-preto.svg"
          alt="Arquivista"
          width={120}
          height={72}
          loading="eager"
          className="dark:hidden"
        />
        <Image
          src="/brand/arquivista-branco.svg"
          alt="Arquivista"
          width={120}
          height={72}
          loading="eager"
          className="hidden dark:block"
        />
        <p className="text-sm text-zinc-500">
          Pergunte sobre os seus PDFs. Toda resposta cita o documento e a página.
        </p>
      </header>
      <Workspace />
    </>
  );
}
