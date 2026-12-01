// Tira as prints das telas para o README (docs/prints), usando o modo demonstração.
// Abre o site num Edge/Chrome sem janela, entra com cada papel e repete o fluxo principal.
// Uso: npm run prints
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { navegador, servidorEstatico } from "./gerar-diagramas.mjs";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DESTINO = path.join(RAIZ, "docs", "prints");
const espera = ms => new Promise(r => setTimeout(r, ms));

const servidor = await servidorEstatico(RAIZ);
// ?demo força o modo demonstração: as prints nunca mexem no banco real do Supabase
const URL_SITE = `http://127.0.0.1:${servidor.address().port}/?demo`;
const browser = await puppeteer.launch({ executablePath: navegador(), headless: true });
fs.mkdirSync(DESTINO, { recursive: true });
const erros = [];

try {
  const page = await browser.newPage();
  page.on("pageerror", e => erros.push(e.message));
  page.on("console", m => { if (m.type() === "error") erros.push(m.text()); });
  await page.setViewport({ width: 1366, height: 860, deviceScaleFactor: 1 });

  const print = async (nome, o = {}) => {
    await espera(o.espera ?? 500);
    if (!o.avisos) await page.evaluate(() => document.querySelectorAll("#toasts .toast").forEach(t => t.remove()));
    if (o.inteira) { await page.evaluate(() => scrollTo(0, 0)); await espera(300); }
    await page.screenshot({ path: path.join(DESTINO, nome + ".png"), fullPage: o.inteira ?? false });
    console.log("print:", nome);
  };
  const clicar = async (seletor, ms = 700) => { await page.click(seletor); await espera(ms); };
  const ir = async hash => { await page.evaluate(h => { location.hash = h; }, hash); await espera(900); };
  const preparar = async (tema = "claro") => {
    await page.goto(URL_SITE);
    await page.evaluate(t => {
      localStorage.clear(); sessionStorage.clear();
      localStorage.setItem("sigma-tema", t);
      sessionStorage.setItem("unimatricula-aviso-demo-fechado", "1");
    }, tema);
    await page.goto(URL_SITE);
    await espera(600);
  };
  const entrar = async email => {
    if (await page.$("#sair")) await clicar("#sair");
    await page.waitForSelector("#form-login");
    await page.$eval("#login-email", (el, v) => { el.value = v; }, email);
    await page.$eval("#login-senha", el => { el.value = "senha123"; });
    await page.$eval("#form-login", f => f.requestSubmit());
    await page.waitForSelector("#sair");
    await espera(1200);
  };
  const confirmarModal = async () => { await page.$eval("#form-confirmar [type=submit]", b => b.click()); await espera(2500); };
  const fecharModal = async () => { await page.$eval("#modal [data-bs-dismiss=modal]", b => b.click()); await espera(500); };

  await preparar();
  await print("01-login");

  // Secretaria
  await entrar("secretaria@example.com");
  await print("02-secretaria-inicio");
  await ir("curriculos");
  await print("03-secretaria-curriculo", { inteira: true });
  await ir("disciplinas");
  await print("04-secretaria-disciplinas");
  await ir("cursos");
  await print("05-secretaria-cursos");
  await ir("usuarios");
  await clicar("#novo-usuario");
  await print("06-secretaria-novo-aluno");
  await fecharModal();

  // Aluno: pega a 60ª vaga, monta o semestre e confirma a inscrição
  await entrar("diego@example.com");
  await clicar('[data-matricular="3"][data-tipo="obrigatoria"]', 1800);
  await clicar('[data-matricular="4"][data-tipo="obrigatoria"]', 1800);
  await clicar('[data-matricular="7"][data-tipo="optativa"]', 1800);
  await clicar('[data-matricular="5"][data-tipo="optativa"]', 1800);
  await print("07-aluno-matricula", { inteira: true });
  await clicar("#confirmar-inscricao");
  await print("08-aluno-confirmar-inscricao");
  await confirmarModal();
  await ir("historico");
  await print("09-aluno-historico", { inteira: true });

  // Aluna que encontra a turma lotada
  await entrar("elisa@example.com");
  await page.evaluate(() => document.querySelector('[data-matricular="3"]')?.closest(".cartao")?.scrollIntoView({ block: "center" }));
  await print("10-aluno-turma-lotada");

  // Professor
  await entrar("bruno.lima@example.com");
  await clicar('[data-turma="4"]', 1500);
  await print("11-professor-turmas", { inteira: true });

  // Secretaria: cobranças e encerramento do período
  await entrar("secretaria@example.com");
  await ir("curriculos");
  await clicar("#encerrar-periodo");
  await print("13-secretaria-encerrar-previa");
  await confirmarModal();
  await print("14-secretaria-periodo-encerrado", { inteira: true });
  await ir("cobrancas");
  await print("12-secretaria-cobrancas");

  // Aluno depois do encerramento: optativa promovida e cobrança de fechamento
  await entrar("diego@example.com");
  await ir("historico");
  await print("18-aluno-historico-encerrado", { inteira: true });

  // Celular
  await preparar();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.reload(); await espera(600);
  await entrar("diego@example.com");
  await print("15-celular-matricula");
  await page.$eval("#botao-menu", b => b.click()); await espera(600);
  await print("16-celular-menu");

  // Tema escuro
  await preparar("escuro");
  await page.setViewport({ width: 1366, height: 860, deviceScaleFactor: 1 });
  await page.reload(); await espera(600);
  await print("17-tema-escuro-login");
  await entrar("diego@example.com");
  await print("19-tema-escuro-matricula");
} finally {
  await browser.close();
  servidor.close();
}

if (erros.length) {
  console.log("\nErros no console do navegador:\n" + [...new Set(erros)].join("\n"));
  process.exit(1);
}
console.log("\nSem erros no console.");
