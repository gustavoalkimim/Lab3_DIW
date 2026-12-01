// Converte a descrição simplificada dos diagramas em elementos completos do Excalidraw
// e exporta SVG/PNG com a própria biblioteca do Excalidraw (@excalidraw/utils).
// Roda dentro do navegador (aberto pelo scripts/gerar-diagramas.mjs).
import { exportScene } from "/node_modules/@excalidraw/utils/dist/prod/index.js";

const FONTE = 5; // Excalifont, a letra "à mão" padrão do Excalidraw
const ALTURA_LINHA = 1.25;
const FONTES_CSS = { 5: "Excalifont", 1: "Virgil", 2: "Liberation Sans", 3: "Cascadia Code" };

let semente = 1;
const aleatorio = () => (semente = (semente * 16807) % 2147483647);

const canvas = document.createElement("canvas");
const ctx = canvas.getContext("2d");

export async function carregarFontes() {
  const fonte = new FontFace("Excalifont", "url('/node_modules/@excalidraw/utils/dist/prod/assets/Excalifont.ttf')");
  document.fonts.add(await fonte.load());
}

export function medir(texto, tamanho = 16, familia = FONTE) {
  ctx.font = `${tamanho}px ${FONTES_CSS[familia]}`;
  const linhas = String(texto).split("\n");
  return {
    largura: Math.max(...linhas.map(l => ctx.measureText(l).width)),
    altura: linhas.length * tamanho * ALTURA_LINHA
  };
}

const base = (tipo, id, x, y, w, h, o = {}) => ({
  id, type: tipo, x, y, width: w, height: h, angle: 0,
  strokeColor: o.cor ?? "#1e1e1e",
  backgroundColor: o.fundo ?? "transparent",
  fillStyle: o.preenchimento ?? "solid",
  strokeWidth: o.espessura ?? 2,
  strokeStyle: o.tracejado ? "dashed" : o.pontilhado ? "dotted" : "solid",
  roughness: o.aspereza ?? 1,
  opacity: o.opacidade ?? 100,
  groupIds: [], frameId: null, index: null,
  roundness: o.redondo ? { type: 3 } : null,
  seed: aleatorio(), version: 1, versionNonce: aleatorio(), isDeleted: false,
  boundElements: null, updated: 1, link: null, locked: false
});

function elementoTexto(id, x, y, texto, o = {}) {
  const tamanho = o.tamanho ?? 16;
  const { largura, altura } = medir(texto, tamanho);
  let px = x;
  if (o.alinhar === "center") px = x - largura / 2;
  if (o.alinhar === "right") px = x - largura;
  return {
    ...base("text", id, px, y, largura, altura, { cor: o.cor, aspereza: 1, espessura: 1 }),
    text: texto, originalText: texto, fontSize: tamanho, fontFamily: FONTE,
    textAlign: o.alinhar ?? "left", verticalAlign: "top",
    containerId: o.container ?? null, autoResize: true, lineHeight: ALTURA_LINHA
  };
}

// Descrição simplificada → elementos do Excalidraw
//   { tipo: "ret" | "elipse" | "losango", id, x, y, w, h, fundo, cor, redondo, tracejado, rotulo: { texto, tamanho, cor } }
//   { tipo: "texto", id, x, y, texto, tamanho, cor, alinhar }
//   { tipo: "seta" | "linha", id, pontos: [[x, y], ...] absolutos, inicio, fim, tracejado, cor, rotulo }
export function montar(descricao) {
  semente = 7;
  const elementos = [];
  for (const d of descricao) {
    if (d.tipo === "texto") {
      elementos.push(elementoTexto(d.id, d.x, d.y, d.texto, d));
      continue;
    }
    if (d.tipo === "seta" || d.tipo === "linha") {
      const [x0, y0] = d.pontos[0];
      const pontos = d.pontos.map(([x, y]) => [x - x0, y - y0]);
      const xs = pontos.map(p => p[0]), ys = pontos.map(p => p[1]);
      const el = {
        ...base(d.tipo === "seta" ? "arrow" : "line", d.id, x0, y0, Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), d),
        points: pontos, lastCommittedPoint: null, startBinding: null, endBinding: null,
        startArrowhead: d.inicio ?? null, endArrowhead: d.tipo === "seta" ? (d.fim === undefined ? "arrow" : d.fim) : null,
        elbowed: false, polygon: false
      };
      elementos.push(el);
      if (d.rotulo) {
        // rótulo solto no ponto indicado (ou no meio do 1º trecho), com fundo branco para não cruzar a linha
        const [mx, my] = d.rotulo.em ?? [(d.pontos[0][0] + d.pontos[1][0]) / 2, (d.pontos[0][1] + d.pontos[1][1]) / 2];
        const tam = d.rotulo.tamanho ?? 15;
        const { largura, altura } = medir(d.rotulo.texto, tam);
        elementos.push({ ...base("rectangle", d.id + "-fundo", mx - largura / 2 - 4, my - altura / 2 - 2, largura + 8, altura + 4, { cor: "transparent", fundo: "#ffffff", espessura: 1, aspereza: 0 }) });
        elementos.push(elementoTexto(d.id + "-rotulo", mx, my - altura / 2, d.rotulo.texto, { tamanho: tam, alinhar: "center", cor: d.rotulo.cor ?? d.cor }));
      }
      continue;
    }
    const tipo = { ret: "rectangle", elipse: "ellipse", losango: "diamond" }[d.tipo];
    const forma = base(tipo, d.id, d.x, d.y, d.w, d.h, d);
    elementos.push(forma);
    if (d.rotulo) {
      const tam = d.rotulo.tamanho ?? 16;
      const { largura, altura } = medir(d.rotulo.texto, tam);
      const texto = elementoTexto(d.id + "-rotulo", d.x + d.w / 2, d.y + (d.h - altura) / 2, d.rotulo.texto,
        { tamanho: tam, alinhar: "center", cor: d.rotulo.cor, container: d.id });
      texto.verticalAlign = "middle";
      forma.boundElements = [{ type: "text", id: texto.id }];
      elementos.push(texto);
    }
  }
  return elementos;
}

const paraBase64 = blob => new Promise(resolve => {
  const leitor = new FileReader();
  leitor.onload = () => resolve(String(leitor.result).split(",")[1]);
  leitor.readAsDataURL(blob);
});

export async function exportar(elementos) {
  const data = { elements: elementos, appState: { viewBackgroundColor: "#ffffff" }, files: {} };
  const svg = await exportScene({ data, type: "svg", config: { padding: 24 } });
  const png = await exportScene({ data, type: "png", config: { padding: 24, scale: 2 } });
  return { svg: svg.outerHTML, png: await paraBase64(png) };
}
