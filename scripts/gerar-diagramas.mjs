// Gera os diagramas UML no Excalidraw: arquivo .excalidraw (abre e edita em excalidraw.com), .svg e .png.
// As descrições ficam em scripts/diagramas/*.js; o desenho é feito pela biblioteca do Excalidraw
// dentro de um navegador sem janela (Edge ou Chrome já instalados, via puppeteer-core).
// Uso: npm run diagramas -- v1   (ou v2)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const VERSAO = process.argv[2] || "v2";
const DIAGRAMAS = (process.argv[3] || "casos-de-uso,classes,pacotes,componentes,estados").split(",");
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".ttf": "font/ttf", ".woff2": "font/woff2", ".css": "text/css", ".json": "application/json" };

export function navegador() {
  const candidatos = [
    process.env.NAVEGADOR,
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
  ].filter(Boolean);
  const achado = candidatos.find(c => fs.existsSync(c));
  if (!achado) throw new Error("Nenhum Edge/Chrome encontrado. Defina a variável NAVEGADOR com o caminho do executável.");
  return achado;
}

export function servidorEstatico(raiz, porta = 0) {
  const servidor = http.createServer((req, res) => {
    const url = decodeURIComponent(new URL(req.url, "http://x").pathname);
    const arquivo = path.normalize(path.join(raiz, url === "/" ? "index.html" : url));
    if (!arquivo.startsWith(raiz)) { res.writeHead(403); return res.end(); }
    fs.readFile(arquivo, (erro, conteudo) => {
      if (erro) { res.writeHead(404); return res.end("404"); }
      res.writeHead(200, { "Content-Type": TIPOS[path.extname(arquivo)] || "application/octet-stream", "Cache-Control": "no-store" });
      res.end(conteudo);
    });
  });
  return new Promise(resolve => servidor.listen(porta, "127.0.0.1", () => resolve(servidor)));
}

async function principal() {
  const servidor = await servidorEstatico(RAIZ);
  const endereco = `http://127.0.0.1:${servidor.address().port}`;
  const browser = await puppeteer.launch({ executablePath: navegador(), headless: true });
  try {
    const page = await browser.newPage();
    page.on("console", m => { if (m.type() === "error") console.log("[navegador]", m.text()); });
    page.on("pageerror", e => console.log("[navegador]", e.message));
    await page.goto(`${endereco}/scripts/diagramas/render.html`);
    await page.waitForFunction("window.pronto === true", { timeout: 30000 });

    const destino = path.join(RAIZ, "docs", "modelos", VERSAO);
    fs.mkdirSync(destino, { recursive: true });
    for (const nome of DIAGRAMAS) {
      const r = await page.evaluate(async (nome, versao) => window.gerar(nome, versao), nome, VERSAO);
      const cena = { type: "excalidraw", version: 2, source: "https://excalidraw.com", elements: r.elementos, appState: { viewBackgroundColor: "#ffffff", gridSize: 20 }, files: {} };
      fs.writeFileSync(path.join(destino, `${nome}.excalidraw`), JSON.stringify(cena, null, 2));
      fs.writeFileSync(path.join(destino, `${nome}.svg`), r.svg);
      fs.writeFileSync(path.join(destino, `${nome}.png`), Buffer.from(r.png, "base64"));
      console.log(`${VERSAO}/${nome}: ${r.elementos.length} elementos → .excalidraw, .svg, .png`);
    }
  } finally {
    await browser.close();
    servidor.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  principal().catch(erro => { console.error(erro); process.exit(1); });
}
