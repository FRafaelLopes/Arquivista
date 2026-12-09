# Changelog

## [0.3.3](https://github.com/FRafaelLopes/Arquivista/compare/v0.3.2...v0.3.3) (2026-12-09)


### Documentação

* **readme:** adiciona as vantagens do projeto ([06503fd](https://github.com/FRafaelLopes/Arquivista/commit/06503fd2ed381e486185224d441073943d06be5d))

## [0.3.2](https://github.com/FRafaelLopes/Arquivista/compare/v0.3.1...v0.3.2) (2026-12-09)


### Desempenho

* **ai:** prepara o modelo e o banco ao iniciar o servidor ([f3b3b0d](https://github.com/FRafaelLopes/Arquivista/commit/f3b3b0d0c07bd13c5492d16923564d1ccc66bebb))
* **chat:** reduz as consultas ao banco em cada pergunta ([193afde](https://github.com/FRafaelLopes/Arquivista/commit/193afdee509c4fa2177aebcdd16de5008a104e03))
* **llm:** reescreve perguntas com menos raciocínio ([022f198](https://github.com/FRafaelLopes/Arquivista/commit/022f19842384aadf88e3bc6ac87ececb0f3cd3a6))


### Documentação

* **spec:** descreve o aquecimento do servidor ([347e70c](https://github.com/FRafaelLopes/Arquivista/commit/347e70ce833f9782754cca1e5608a645bed4b687))

## [0.3.1](https://github.com/FRafaelLopes/Arquivista/compare/v0.3.0...v0.3.1) (2026-12-09)


### Correções

* **app:** aceita conexões só deste computador ([956bf6b](https://github.com/FRafaelLopes/Arquivista/commit/956bf6b18c394f38272477a2c31e76fbec947553))

## [0.3.0](https://github.com/FRafaelLopes/Arquivista/compare/v0.2.1...v0.3.0) (2026-12-09)


### Funcionalidades

* **chat:** entende perguntas de acompanhamento ([19c58ef](https://github.com/FRafaelLopes/Arquivista/commit/19c58ef5ebfdf736cde086de22d7b44b69f53e62))
* **pdf:** lê páginas escaneadas com ocr ([011664d](https://github.com/FRafaelLopes/Arquivista/commit/011664d846079a309f9216f1a8b71f8f2bdb289c))


### Documentação

* descreve ocr e perguntas de acompanhamento ([90066ad](https://github.com/FRafaelLopes/Arquivista/commit/90066ad739cab39817bb1946292524f8a7899e2f))

## [0.2.1](https://github.com/FRafaelLopes/Arquivista/compare/v0.2.0...v0.2.1) (2026-12-08)


### Documentação

* orienta reinício do servidor e merge com rebase ([67d6085](https://github.com/FRafaelLopes/Arquivista/commit/67d6085ba8134cce2af043647b60db9f99314d2a))

## [0.2.0](https://github.com/FRafaelLopes/Arquivista/compare/v0.1.0...v0.2.0) (2026-12-08)


### Funcionalidades

* **app:** inicia o projeto com um comando só ([b548bf0](https://github.com/FRafaelLopes/Arquivista/commit/b548bf0a1ec7d97b411cf55324c32722c4e9fdf8))
* **chat:** salva as respostas e cria rotas de conversas ([8a997cf](https://github.com/FRafaelLopes/Arquivista/commit/8a997cfe0d80f3a1e9b64bda42740d8773a149dc))
* **db:** cria tabelas de conversas e mensagens ([59c883e](https://github.com/FRafaelLopes/Arquivista/commit/59c883ea313ff69b3d7bb15fe406c32dd1a4e7f3))
* **ui:** adiciona lista de conversas ([93a41d5](https://github.com/FRafaelLopes/Arquivista/commit/93a41d53f496785e700ae6654defb9b21450e8f4))


### Documentação

* adiciona guia de contribuição ([a819de1](https://github.com/FRafaelLopes/Arquivista/commit/a819de17d11c602a6a850a2f1342f95f69134502))
* descreve conversas salvas e o comando iniciar ([791a3a4](https://github.com/FRafaelLopes/Arquivista/commit/791a3a41e985b6b2bb32c59c0cd830d01a8f2cf3))

## 0.1.0 (2026-12-08)


### Funcionalidades

* **ai:** gera embeddings localmente com transformers.js ([2c72346](https://github.com/FRafaelLopes/Arquivista/commit/2c72346ce91e561b155f82ebe2f970e859645368))
* **app:** valida variáveis de ambiente com zod ([113c683](https://github.com/FRafaelLopes/Arquivista/commit/113c6832ffdc690868f95a217082ef9bc4fbe754))
* **chat:** adiciona rota com o texto do trecho citado ([a55e299](https://github.com/FRafaelLopes/Arquivista/commit/a55e2999456ef23a371fd0de8dc108cbbd4d02b7))
* **chat:** monta prompt com trechos numerados ([1a7688e](https://github.com/FRafaelLopes/Arquivista/commit/1a7688e12f597c8ea79f330d631794633a9c28ad))
* **chat:** responde em streaming com fontes ([46b18f2](https://github.com/FRafaelLopes/Arquivista/commit/46b18f2a1bb457656884a6b406cf571d356d0261))
* **chunker:** divide páginas em trechos com sobreposição ([c26d8d7](https://github.com/FRafaelLopes/Arquivista/commit/c26d8d778c9e165c28a7487b2f3846bf1ca51f33))
* **db:** cria índice hnsw para embeddings ([c850d20](https://github.com/FRafaelLopes/Arquivista/commit/c850d205979e61e04d65a9fce5ef27fef9c5638c))
* **db:** cria schema de documentos e trechos com pgvector ([90a483d](https://github.com/FRafaelLopes/Arquivista/commit/90a483dae596a5d96d7b9922d7c47a63d980f13b))
* **db:** implementa busca por similaridade ([15b6330](https://github.com/FRafaelLopes/Arquivista/commit/15b6330076710fd18f69f702b403c4a80b9a71e0))
* **docs-api:** cria rotas de envio, listagem e exclusão ([6ca61f0](https://github.com/FRafaelLopes/Arquivista/commit/6ca61f01527b7972d5f932f0e8b03156e319762e))
* **llm:** gera respostas em streaming pelo groq ([6e8e02c](https://github.com/FRafaelLopes/Arquivista/commit/6e8e02c5408dfbc4ca5344dbe5366533637e357d))
* **pdf:** extrai texto por página ([2057406](https://github.com/FRafaelLopes/Arquivista/commit/2057406b4c2e6bc345351a8270f183c914762540))
* **ui:** adiciona filtro por documento ([1bb5d7b](https://github.com/FRafaelLopes/Arquivista/commit/1bb5d7b7b34100f4d72ed147ef57580d0fad5686))
* **ui:** cria área de envio e lista de documentos ([05ae9f5](https://github.com/FRafaelLopes/Arquivista/commit/05ae9f53bcbcfda596f086575b632e8b87c2a180))
* **ui:** cria painel de chat com fontes clicáveis ([729aa2e](https://github.com/FRafaelLopes/Arquivista/commit/729aa2e1a31973f0f0529bf499326dff66c83fb3))


### Correções

* **ai:** troca embeddings por modelo multilíngue ([71f899a](https://github.com/FRafaelLopes/Arquivista/commit/71f899a6e31547416b4b53b7077bccca05bd5e55))
* **db:** cria a conexão com o banco só no primeiro uso ([c86908a](https://github.com/FRafaelLopes/Arquivista/commit/c86908a615174b1608004f751add899fc642f421))
* **llm:** troca modelo do groq descontinuado por gpt-oss-120b ([5b1a927](https://github.com/FRafaelLopes/Arquivista/commit/5b1a9270cdfa19dd4a67e318467923980e731497))


### Refatorações

* **db:** move cliente do prisma para lib/db ([39c7c0b](https://github.com/FRafaelLopes/Arquivista/commit/39c7c0b9ba034974ca33d8de9b843d5732e73af2))


### Documentação

* **readme:** adiciona tutorial de uso ([b2d5ad9](https://github.com/FRafaelLopes/Arquivista/commit/b2d5ad9fa778168a6508937c38eeed50807f8354))
* **readme:** apresenta o projeto com logo ([4a224df](https://github.com/FRafaelLopes/Arquivista/commit/4a224dfc7613ca984bc627cd6c2732e14ef3311d))
* **readme:** descreve instalação, arquitetura e decisões ([1304645](https://github.com/FRafaelLopes/Arquivista/commit/13046456c73a7f5394eae546b4c6873d81ac0624))
* **spec:** adiciona groq como provedor opcional de respostas ([abfee5a](https://github.com/FRafaelLopes/Arquivista/commit/abfee5af473ea06151d28eb501d0b90a5c3e6090))
* **spec:** adota groq para respostas e embeddings locais ([fd3b93b](https://github.com/FRafaelLopes/Arquivista/commit/fd3b93bcb63c056cd09b40c98d915f19aa77d912))
* **spec:** atualiza modelo de dados para o prisma 7 ([27b8fd6](https://github.com/FRafaelLopes/Arquivista/commit/27b8fd6520b55eb2cc6e7becfbd55b4aa67834e4))
* **spec:** marca etapa 3 como concluída ([9b58b09](https://github.com/FRafaelLopes/Arquivista/commit/9b58b0936dde78f683005c8212f97021df3d732a))
* **spec:** marca etapa 4 como concluída ([c1a9a2c](https://github.com/FRafaelLopes/Arquivista/commit/c1a9a2c27ef39e8b27556f1d10dbe074c2c5a576))
* **spec:** marca etapa 5 como concluída ([ea596a8](https://github.com/FRafaelLopes/Arquivista/commit/ea596a89c4907b246a918ffced9ba0f41391dbd2))
* **spec:** marca etapa 6 como concluída ([46e5dee](https://github.com/FRafaelLopes/Arquivista/commit/46e5dee64936dc1bcf372784f3287d155f9acb9c))
* **spec:** marca etapa 7 como concluída ([9f97949](https://github.com/FRafaelLopes/Arquivista/commit/9f97949c657f20cad0ae4a5d294ccc5abbe5753d))
* **spec:** organiza estrutura de pastas por assunto ([7d00e64](https://github.com/FRafaelLopes/Arquivista/commit/7d00e643096b96f16cd5b36c7baccf6a00e7b7fa))
* **spec:** troca gif de demonstração por tutorial de uso ([c700526](https://github.com/FRafaelLopes/Arquivista/commit/c7005264b2aa27df7a74c464bdd5bc5d1410cf94))
