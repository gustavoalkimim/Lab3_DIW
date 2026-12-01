"use strict";
// Servidor estático do SIGMA (porta 5530) com recarga automática ao salvar arquivos.
// O banco e a autenticação ficam no Supabase; sem chaves em js/dados/config.js o site roda em modo demonstração.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORTA = Number(process.env.PORTA) || 5530;
const RAIZ = path.join(__dirname, "..");
const TIPOS = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".ico": "image/x-icon", ".woff": "font/woff", ".woff2": "font/woff2", ".map": "application/json", ".md": "text/markdown; charset=utf-8"
};
const SCRIPT_RECARGA = `<script>(() => { const es = new EventSource("/__recarregar"); es.onmessage = () => location.reload(); })();</script>`;

const clientes = new Set();
let espera;
fs.watch(RAIZ, { recursive: true }, (evento, arquivo) => {
  if (!arquivo) return;
  const rel = arquivo.replace(/\\/g, "/");
  if (/^(node_modules|\.git|docs|scripts|supabase)(\/|$)/.test(rel)) return;
  clearTimeout(espera);
  espera = setTimeout(() => {
    console.log("Alterado: " + rel + " -> recarregando navegador");
    for (const res of clientes) res.write("data: recarregar\n\n");
  }, 150);
});

http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  if (url === "/__recarregar") {
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
    res.write(": conectado\n\n");
    clientes.add(res);
    req.on("close", () => clientes.delete(res));
    return;
  }
  let arquivo = path.normalize(path.join(RAIZ, url === "/" ? "index.html" : url));
  if (!arquivo.startsWith(RAIZ) || path.basename(arquivo).startsWith(".") || arquivo.includes("node_modules")) {
    res.writeHead(403); return res.end("Proibido");
  }
  fs.stat(arquivo, (erro, info) => {
    if (!erro && info.isDirectory()) arquivo = path.join(arquivo, "index.html");
    fs.readFile(arquivo, (erroLeitura, conteudo) => {
      if (erroLeitura) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); return res.end("Não encontrado"); }
      const ext = path.extname(arquivo).toLowerCase();
      res.writeHead(200, { "Content-Type": TIPOS[ext] || "application/octet-stream", "Cache-Control": "no-store" });
      res.end(ext === ".html" ? conteudo.toString().replace("</body>", SCRIPT_RECARGA + "</body>") : conteudo);
    });
  });
}).listen(PORTA, "127.0.0.1", () => {
  console.log(`\nSIGMA: http://localhost:${PORTA}   (recarrega sozinho ao salvar arquivos)\n`);
});
