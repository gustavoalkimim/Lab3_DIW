// Diagrama de componentes (arquitetura física)
import { criarUml, CORES } from "../uml.js";

export function desenhar({ medir, versao }) {
  const u = criarUml(medir);
  const els = [...u.titulo(40, 20, `Diagrama de Componentes (${versao})`, "Navegador e Supabase pela Internet · sistema de cobranças externo")];

  // Nó do navegador (caixa 3D)
  const no = (x, y, w, h, nome, o) => {
    const d = 18;
    els.push({ tipo: "ret", id: u.id("no"), x, y, w, h, fundo: o.fundo, cor: o.cor, opacidade: 60, aspereza: 0.8 });
    els.push(u.linha([[x, y], [x + d, y - d], [x + w + d, y - d], [x + w, y]], { cor: o.cor, espessura: 2 }));
    els.push(u.linha([[x + w + d, y - d], [x + w + d, y + h - d], [x + w, y + h]], { cor: o.cor, espessura: 2 }));
    els.push(u.texto(x + 20, y + 14, nome, { tamanho: 20 }));
    if (o.sub) els.push(u.texto(x + 20, y + 42, o.sub, { tamanho: 15, cor: "#495057" }));
  };

  no(40, 150, 820, 760, "«device» Navegador", { fundo: CORES.zonaAzul, cor: CORES.tracoAzul, sub: "Secretaria, Aluno e Professor · Edge, Chrome, Firefox (desktop e celular)" });
  els.push({ tipo: "ret", id: "app", x: 80, y: 230, w: 520, h: 500, fundo: "#ffffff", cor: CORES.tracoRoxo, redondo: true, aspereza: 0.8 });
  els.push(u.texto(100, 246, "«component» App web UniMatrícula", { tamanho: 18 }));
  els.push(u.texto(100, 272, "HTML5 + CSS3 + JavaScript (módulos ES) + Bootstrap 5.3.3", { tamanho: 14, cor: "#495057" }));
  const paginas = u.componente(120, 320, 440, 90, "Construção dinâmica das páginas\n(js/paginas)", { fundo: CORES.roxo, cor: CORES.tracoRoxo });
  const gestao = u.componente(120, 460, 440, 90, "Gestão de matrículas · regras\n(js/gestao)", { fundo: CORES.azul, cor: CORES.tracoAzul });
  const dados = u.componente(120, 600, 440, 90, "Acesso a dados\n(js/dados/banco.js)", { fundo: CORES.verde, cor: CORES.tracoVerde });
  const sdk = u.componente(640, 600, 190, 90, "supabase-js\n2.49.4", { fundo: CORES.teal, cor: "#0c8599" });
  const local = { tipo: "ret", id: "local", x: 640, y: 780, w: 190, h: 90, fundo: CORES.cinza, cor: CORES.tracoSuave, redondo: true, rotulo: { texto: "localStorage\n(modo demonstração)", tamanho: 15 } };
  const bootstrap = u.componente(640, 320, 190, 90, "Bootstrap 5\n+ Icons", { fundo: CORES.rosa, cor: "#a61e4d" });
  for (const c of [paginas, gestao, dados, sdk, bootstrap]) els.push(...c.els);
  els.push(local);

  const usa = (pontos, texto, em, o = {}) => els.push(u.seta(pontos, { tracejado: true, espessura: 1.5, rotulo: texto ? { texto, em, tamanho: 14 } : undefined, ...o }));
  usa([[340, 410], [340, 460]], "«use»", [390, 435]);
  usa([[340, 550], [340, 600]], "«use»", [390, 575]);
  usa([[560, 645], [640, 645]]);
  usa([[560, 365], [640, 365]]);
  usa([[340, 690], [340, 825], [640, 825]], "sem credenciais", [460, 825]);

  // Nuvem do Supabase
  const SX = 1080;
  no(SX, 150, 640, 760, "«cloud» Supabase", { fundo: CORES.zonaVerde, cor: CORES.tracoVerde, sub: "Projeto gratuito · HTTPS" });
  const auth = u.componente(SX + 40, 250, 260, 90, "Supabase Auth\n(e-mail e senha, JWT)", { fundo: CORES.amarelo, cor: "#e67700" });
  const rest = u.componente(SX + 340, 250, 260, 90, "PostgREST\n(API REST automática)", { fundo: CORES.amarelo, cor: "#e67700" });
  els.push(...auth.els, ...rest.els);
  // banco (cilindro)
  const bx = SX + 90, by = 440, bw = 460, bh = 300;
  els.push({ tipo: "ret", id: "db-corpo", x: bx, y: by + 30, w: bw, h: bh - 30, fundo: CORES.teal, cor: "#0c8599", aspereza: 0.8 });
  els.push({ tipo: "elipse", id: "db-base", x: bx, y: by + bh - 30, w: bw, h: 60, fundo: CORES.teal, cor: "#0c8599", aspereza: 0.8 });
  els.push({ tipo: "ret", id: "db-tampa-fundo", x: bx + 2, y: by + bh - 40, w: bw - 4, h: 40, fundo: CORES.teal, cor: "transparent", espessura: 0, aspereza: 0 });
  els.push({ tipo: "elipse", id: "db-topo", x: bx, y: by, w: bw, h: 60, fundo: "#e3fafc", cor: "#0c8599", aspereza: 0.8 });
  els.push(u.texto(bx + bw / 2, by + 80, "«database» PostgreSQL", { tamanho: 19, alinhar: "center" }));
  els.push(u.texto(bx + 30, by + 120, "tabelas: perfis, cursos, disciplinas, curriculos,\nofertas, matriculas, notificacoes_cobranca\n\nRLS por papel (03_politicas.sql)\ntriggers: validar_matricula (60 vagas, 4 + 2,\nperíodo), preencher_notificacao\nfunções: papel_atual(), vagas_ocupadas()", { tamanho: 15 }));

  usa([[auth.cx, auth.base], [auth.cx, by + 20]], "", null, { tracejado: false });
  usa([[rest.cx, rest.base], [rest.cx, by + 20]], "SQL", [rest.cx + 26, (rest.base + by) / 2], { tracejado: false });

  // Internet
  els.push(u.seta([[830, 670], [1000, 670], [1000, 295], [auth.x, 295]], { espessura: 2, cor: CORES.tracoAzul, rotulo: { texto: "login\nHTTPS", em: [1035, 480], tamanho: 14 } }));
  els.push(u.seta([[830, 620], [960, 620], [960, 220], [rest.cx, 220], [rest.cx, rest.y]], { espessura: 2, cor: CORES.tracoAzul, rotulo: { texto: "CRUD + rpc\nHTTPS", em: [915, 420], tamanho: 14 } }));

  // Sistema de cobranças
  const cob = u.componente(SX + 60, 990, 520, 90, "«external» Sistema de Cobranças\nlê notificacoes_cobranca", { fundo: CORES.laranja, cor: CORES.tracoLaranja });
  els.push(...cob.els);
  usa([[cob.cx, cob.y], [cob.cx, by + bh + 30]], "«read»", [cob.cx + 40, cob.y - 50]);

  return els;
}
