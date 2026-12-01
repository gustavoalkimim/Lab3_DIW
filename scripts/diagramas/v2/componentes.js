// Diagrama de componentes v2 (corrigido após a revisão): só componentes e interfaces
// Interface fornecida = linha + círculo (pirulito); interface requerida = seta tracejada «use» até o círculo.
import { criarUml, CORES } from "../uml.js";

export function desenhar({ medir, versao }) {
  const u = criarUml(medir);
  const els = [...u.titulo(40, 20, `Diagrama de Componentes (${versao})`, "Componentes do SIGMA e as interfaces entre eles · ○— interface fornecida · - - -> «use» interface requerida")];

  const fronteira = (x, y, w, h, nome, cor) => {
    els.push({ tipo: "ret", id: u.id("front"), x, y, w, h, fundo: "transparent", cor, tracejado: true, redondo: true, espessura: 1.5 });
    els.push(u.texto(x + 16, y + 10, nome, { tamanho: 17, cor }));
  };
  const comp = (x, y, w, h, texto, cor) => { const c = u.componente(x, y, w, h, texto, cor); els.push(...c.els); return c; };
  // Pirulito: círculo da interface + linha até o componente que a fornece
  const interface_ = (cx, cy, de, rotulo, pos) => {
    els.push(u.linha([de, [cx, cy]], { cor: CORES.traco, espessura: 1.5 }));
    els.push({ tipo: "elipse", id: u.id("if"), x: cx - 11, y: cy - 11, w: 22, h: 22, fundo: "#ffffff", cor: CORES.traco, espessura: 2, aspereza: 0 });
    els.push(u.texto(pos[0], pos[1], rotulo, { tamanho: 14, cor: "#343a40", alinhar: pos[2] ?? "left" }));
  };
  const usa = pontos => els.push(u.seta(pontos, { tracejado: true, espessura: 1.5, cor: CORES.traco }));

  const AZUL = { fundo: CORES.azul, cor: CORES.tracoAzul }, ROXO = { fundo: CORES.roxo, cor: CORES.tracoRoxo };
  const VERDE = { fundo: CORES.verde, cor: CORES.tracoVerde }, TEAL = { fundo: CORES.teal, cor: "#0c8599" };
  const AMARELO = { fundo: CORES.amarelo, cor: "#e67700" }, ROSA = { fundo: CORES.rosa, cor: "#a61e4d" };

  // Executa no navegador
  fronteira(40, 130, 880, 920, "executa no navegador (secretaria, aluno, professor)", CORES.tracoAzul);
  const paginas = comp(100, 180, 380, 90, "js/paginas\nconstrução dinâmica das páginas", ROXO);
  const gestao = comp(100, 380, 380, 90, "js/gestao\nregras de negócio (classes)", AZUL);
  const banco = comp(100, 580, 380, 90, "js/dados/banco.js\nponto único de acesso a dados", VERDE);
  const supa = comp(100, 790, 240, 90, "supabaseBanco.js", VERDE);
  const local = comp(100, 940, 240, 80, "bancoLocal.js\n(modo demonstração)", { fundo: CORES.cinza, cor: CORES.tracoSuave, tamanho: 15 });
  const sdk = comp(660, 790, 200, 90, "supabase-js\n2.49.4", TEAL);
  const bootstrap = comp(660, 180, 200, 90, "Bootstrap 5.3.3\n+ Icons", ROSA);

  interface_(290, 330, [290, gestao.y], "Regras: Curso, Curriculo, Oferta,\nMatricula, Aluno, sessao…", [310, 312]);
  usa([[290, paginas.base], [290, 318]]);
  interface_(290, 530, [290, banco.y], "IBanco: auth · tabela() · rpc()", [310, 520]);
  usa([[290, gestao.base], [290, 518]]);
  usa([[200, banco.base], [200, supa.y]]);
  usa([[banco.x, 640], [70, 640], [70, 980], [local.x, 980]]);
  interface_(630, 225, [bootstrap.x, 225], "UI: CSS + JS", [545, 245]);
  usa([[paginas.dir, 225], [618, 225]]);
  interface_(630, 835, [sdk.x, 835], "cliente\nSupabase", [630, 858, "center"]);
  usa([[supa.dir, 835], [618, 835]]);
  interface_(470, 980, [470, 1030], "Web Storage\n(do navegador)", [490, 960]);
  usa([[local.dir, 980], [458, 980]]);

  // Supabase (nuvem)
  fronteira(1060, 130, 770, 800, "Supabase (nuvem, HTTPS)", CORES.tracoVerde);
  const auth = comp(1170, 190, 230, 100, "Supabase Auth\ne-mail e senha, JWT", AMARELO);
  const rest = comp(1170, 330, 230, 100, "PostgREST\nAPI REST automática", AMARELO);
  interface_(1100, 240, [auth.x, 240], "Auth API", [1100, 260, "center"]);
  interface_(1100, 380, [rest.x, 380], "REST API\n+ rpc", [1100, 400, "center"]);
  usa([[sdk.dir, 815], [950, 815], [950, 240], [1088, 240]]);
  usa([[sdk.dir, 855], [990, 855], [990, 380], [1088, 380]]);

  // PostgreSQL (cilindro)
  const bx = 1500, by = 190, bw = 290, bh = 520;
  els.push({ tipo: "ret", id: "db-corpo", x: bx, y: by + 30, w: bw, h: bh - 30, fundo: CORES.teal, cor: "#0c8599", aspereza: 0.8 });
  els.push({ tipo: "elipse", id: "db-base", x: bx, y: by + bh - 30, w: bw, h: 60, fundo: CORES.teal, cor: "#0c8599", aspereza: 0.8 });
  els.push({ tipo: "ret", id: "db-tampa", x: bx + 2, y: by + bh - 40, w: bw - 4, h: 40, fundo: CORES.teal, cor: "transparent", espessura: 0, aspereza: 0 });
  els.push({ tipo: "elipse", id: "db-topo", x: bx, y: by, w: bw, h: 60, fundo: "#e3fafc", cor: "#0c8599", aspereza: 0.8 });
  els.push(u.texto(bx + bw / 2, by + 74, "«component»\nPostgreSQL", { tamanho: 18, alinhar: "center" }));
  els.push(u.texto(bx + 20, by + 140, "tabelas: perfis, cursos,\ndisciplinas, curriculos, ofertas,\nmatriculas, notificacoes_cobranca\n\nRLS por papel\ntriggers: validar_matricula,\nvalidar_oferta,\npreencher_notificacao\nfunções: papel_atual(), hoje(),\nvagas_ocupadas(),\nencerrar_periodo()", { tamanho: 14 }));
  interface_(1460, 310, [bx, 310], "SQL", [1460, 274, "center"]);
  usa([[auth.dir, 240], [1450, 302]]);
  usa([[rest.dir, 380], [1450, 318]]);

  // Sistema de cobranças (externo)
  interface_(1420, 1010, [bx + bw / 2, by + bh + 30], "notificacoes_cobranca\n(INSERT)", [1440, 1000]);
  const cob = comp(1180, 1090, 480, 90, "«external» Sistema de Cobranças\n(simulado no protótipo)", { fundo: CORES.laranja, cor: CORES.tracoLaranja });
  usa([[1420, cob.y], [1420, 1022]]);
  const n = u.nota(100, 1090, "Integração com cobranças: no protótipo, cada notificação é uma linha em\nnotificacoes_cobranca (inscrição, atualização e fechamento), vista pela\nsecretaria na tela Cobranças. Em produção, um Database Webhook do\nSupabase faria um POST ao sistema de cobranças a cada INSERT.", { tamanho: 14 });
  els.push(...n.els);

  return els;
}
