// Diagrama de estados: Currículo, Oferta e Matrícula
import { criarUml, CORES } from "../uml.js";

export function desenhar({ medir, versao }) {
  const u = criarUml(medir);
  const els = [...u.titulo(40, 20, `Diagrama de Estados (${versao})`, "Ciclo de vida do currículo, da disciplina ofertada e da matrícula")];

  const estado = (x, y, nome, fundo = CORES.verde, cor = CORES.tracoVerde, w = 170) =>
    ({ tipo: "ret", id: u.id("estado"), x, y, w, h: 60, fundo, cor, redondo: true, rotulo: { texto: nome, tamanho: 19 } });
  const inicial = (x, y) => ({ tipo: "elipse", id: u.id("ini"), x, y, w: 24, h: 24, fundo: "#1e1e1e", cor: "#1e1e1e", preenchimento: "solid" });
  const final = (x, y) => [
    { tipo: "elipse", id: u.id("fim"), x, y, w: 30, h: 30, fundo: "transparent", cor: "#1e1e1e" },
    { tipo: "elipse", id: u.id("fim"), x: x + 7, y: y + 7, w: 16, h: 16, fundo: "#1e1e1e", cor: "#1e1e1e" }
  ];
  const zona = (y, h, nome, classe) => [
    { tipo: "ret", id: u.id("zona"), x: 30, y, w: 1340, h, fundo: CORES.zonaAzul, cor: "#bac8ff", espessura: 1, redondo: true, opacidade: 45 },
    { tipo: "texto", id: u.id("zona-nome"), x: 50, y: y + 12, texto: nome, tamanho: 22 },
    { tipo: "texto", id: u.id("zona-classe"), x: 50, y: y + 42, texto: classe, tamanho: 15, cor: "#495057" }
  ];

  // Currículo
  let y = 110;
  els.push(...zona(y, 210, "Currículo", "curriculos.status"));
  const yc = y + 110;
  els.push(inicial(80, yc - 12));
  els.push(estado(230, yc - 30, "planejado", CORES.cinza, CORES.tracoSuave));
  els.push(estado(640, yc - 30, "aberto", CORES.verde, CORES.tracoVerde));
  els.push(estado(1040, yc - 30, "encerrado", CORES.cinza, CORES.tracoSuave));
  els.push(...final(1290, yc - 15));
  els.push(u.seta([[104, yc], [230, yc]], { rotulo: { texto: "gerarCurriculo()", em: [150, yc - 30] } }));
  els.push(u.seta([[400, yc], [640, yc]], { rotulo: { texto: "abrirPeriodo()\n[tem disciplinas e nenhum\noutro período aberto]", em: [520, yc + 52], tamanho: 14 } }));
  els.push(u.seta([[810, yc], [1040, yc]], { rotulo: { texto: "encerrarPeriodo()", em: [925, yc - 26] } }));
  els.push(u.seta([[1210, yc], [1290, yc]]));

  // Oferta
  y = 350;
  els.push(...zona(y, 300, "Oferta (disciplina no semestre)", "ofertas.status"));
  const yo = y + 150;
  els.push(inicial(80, yo - 12));
  els.push(estado(230, yo - 30, "aberta", CORES.azul, CORES.tracoAzul));
  els.push({ tipo: "losango", id: u.id("escolha"), x: 590, y: yo - 30, w: 60, h: 60, fundo: "#ffffff", cor: "#1e1e1e" });
  els.push(estado(900, y + 60, "ativa", CORES.verde, CORES.tracoVerde));
  els.push(estado(900, y + 200, "cancelada", CORES.vermelho, "#e03131"));
  els.push(...final(1290, yo - 15));
  els.push(u.seta([[104, yo], [230, yo]], { rotulo: { texto: "adicionada ao\ncurrículo", em: [167, yo - 36], tamanho: 14 } }));
  els.push(u.seta([[400, yo], [590, yo]], { rotulo: { texto: "fim do período\n(encerrarPeriodo)", em: [495, yo - 36], tamanho: 14 } }));
  els.push(u.seta([[620, yo - 30], [620, y + 90], [900, y + 90]], { rotulo: { texto: "[ocupadas ≥ 3]", em: [760, y + 90] } }));
  els.push(u.seta([[620, yo + 30], [620, y + 230], [900, y + 230]], { rotulo: { texto: "[ocupadas < 3]", em: [760, y + 230] } }));
  els.push(u.seta([[1070, y + 90], [1305, y + 90], [1305, yo - 15]], { fim: "arrow" }));
  els.push(u.seta([[1070, y + 230], [1305, y + 230], [1305, yo + 15]], { fim: "arrow" }));
  const n1 = u.nota(150, y + 210, "\"lotada\" não é um estado gravado:\né aberta com ocupadas = vagas (60)", { tamanho: 14 });
  els.push(...n1.els);
  els.push(u.linha([[n1.cx, n1.y], [315, yo + 30]], { tracejado: true, cor: "#e67700", espessura: 1.5 }));

  // Matrícula
  y = 680;
  els.push(...zona(y, 230, "Matrícula", "matriculas.status"));
  const ym = y + 130;
  els.push(inicial(80, ym - 12));
  els.push(estado(330, ym - 30, "ativa", CORES.verde, CORES.tracoVerde));
  els.push(estado(900, ym - 30, "cancelada", CORES.cinza, CORES.tracoSuave));
  els.push(u.seta([[104, ym], [330, ym]], { rotulo: { texto: "matricular(tipo)\n[no período, com vaga,\ndentro do limite 4 + 2]", em: [215, ym + 55], tamanho: 14 } }));
  els.push(u.seta([[500, ym - 15], [900, ym - 15]], { rotulo: { texto: "cancelar() [no período] ou disciplina cancelada no encerramento", em: [700, ym - 42], tamanho: 14 } }));
  els.push(u.seta([[900, ym + 15], [500, ym + 15]], { rotulo: { texto: "matricular de novo [no período, com vaga]", em: [700, ym + 42], tamanho: 14 } }));

  return els;
}
