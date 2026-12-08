// Inicia o Arquivista com um comando só (`pnpm iniciar` ou dois cliques em iniciar.cmd):
// confere o .env, instala as dependências se faltarem, atualiza o banco,
// sobe o servidor e abre o navegador.
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync } from 'node:fs';

const URL = 'http://localhost:3000';
const REQUIRED = ['DATABASE_URL', 'GROQ_API_KEY'];

function stop(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit', shell: true });
    child.on('exit', (code) =>
      code === 0 ? resolve() : reject(new Error(`${command} ${args.join(' ')} falhou`)),
    );
  });
}

async function isUp() {
  try {
    await fetch(URL, { signal: AbortSignal.timeout(2000) });
    return true;
  } catch {
    return false;
  }
}

function openBrowser() {
  const opener =
    process.platform === 'win32'
      ? ['cmd', ['/c', 'start', '', URL]]
      : [process.platform === 'darwin' ? 'open' : 'xdg-open', [URL]];
  spawn(opener[0], opener[1], { stdio: 'ignore', detached: true }).unref();
}

// 1. .env: cria a partir do exemplo e confere as variáveis obrigatórias (sem mostrar os valores).
if (!existsSync('.env')) {
  copyFileSync('.env.example', '.env');
  stop('Criei o arquivo .env. Preencha DATABASE_URL e GROQ_API_KEY nele e rode de novo.');
}
// Valor de uma variável num arquivo .env, sem aspas ('' se não existir).
function readVar(file, name) {
  const match = readFileSync(file, 'utf8').match(new RegExp(`^${name}=(.*)$`, 'm'));
  return match ? match[1].trim().replace(/^["']|["']$/g, '') : '';
}
// Falta se estiver vazia ou igual ao valor de exemplo do .env.example.
const missing = REQUIRED.filter((name) => {
  const value = readVar('.env', name);
  return value === '' || value === readVar('.env.example', name);
});
if (missing.length > 0) stop(`Preencha no arquivo .env: ${missing.join(', ')}`);

// 2. Já está rodando? Só abre o navegador.
if (await isUp()) {
  console.log(`O Arquivista já está rodando em ${URL}`);
  openBrowser();
  process.exit(0);
}

try {
  // 3. Dependências (só na primeira vez).
  if (!existsSync('node_modules')) await run('pnpm', ['install']);

  // 4. Banco: aplica as migrations que faltarem (não faz nada se já estiver em dia).
  await run('pnpm', ['db:migrate']);
} catch (error) {
  stop(error.message);
}

// 5. Sobe o servidor e abre o navegador quando ele responder.
console.log(`\nIniciando em ${URL} (para encerrar, feche esta janela ou aperte Ctrl+C)\n`);
const server = spawn('pnpm', ['dev'], { stdio: 'inherit', shell: true });
server.on('exit', (code) => process.exit(code ?? 0));

for (let i = 0; i < 60; i++) {
  await new Promise((resolve) => setTimeout(resolve, 1000));
  if (await isUp()) {
    openBrowser();
    break;
  }
}
