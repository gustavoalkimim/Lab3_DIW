// Diagrama de classes v2 (corrigido após a revisão)
import { criarUml, CORES } from "../uml.js";

const est = t => ({ texto: t, estatico: true });

export function desenhar({ medir, versao }) {
  const u = criarUml(medir);
  const els = [...u.titulo(40, 20, `Diagrama de Classes (${versao})`, "Atributos = colunas do Supabase (as chaves estrangeiras aparecem como associações) · Métodos = métodos de js/gestao · sublinhado = estático")];
  const add = c => { els.push(...c.els); return c; };

  const AZUL = { fundo: CORES.azul, cor: CORES.tracoAzul };
  const VERDE = { fundo: CORES.verde, cor: CORES.tracoVerde };
  const ROXO = { fundo: CORES.roxo, cor: CORES.tracoRoxo };
  const LARANJA = { fundo: CORES.laranja, cor: CORES.tracoLaranja };
  const CINZA = { fundo: CORES.cinza, cor: CORES.tracoSuave };

  const defs = {
    usuario: { nome: "Usuario", estereotipo: "«abstract» · tabela perfis", ...ROXO,
      atributos: [est("+ PAPEL : Papel"), "+ nome : string", "+ email : string", "+ papel : Papel", "+ criado_em : datetime", "+ «get» descricaoPapel : string"],
      metodos: [est("+ criar(dados) : Usuario"), est("+ listar(opcoes) : Usuario[]"), est("+ buscar(id) : Usuario"), est("+ cadastrar(dados, senha) : Usuario"), "+ validar() : void"] },
    curso: { nome: "Curso", estereotipo: "tabela cursos", ...AZUL,
      atributos: ["+ nome : string", "+ creditos : int"],
      metodos: [est("+ listar() : Curso[]"), "+ disciplinas() : Disciplina[]", "+ validar() : void", "+ excluir() : void"] },
    disciplina: { nome: "Disciplina", estereotipo: "tabela disciplinas", ...AZUL,
      atributos: ["+ codigo : string", "+ nome : string", "+ creditos : int"],
      metodos: [est("+ listar(opcoes) : Disciplina[]"), "+ validar() : void", "+ salvar() : Disciplina", "+ excluir() : void"] },
    oferta: { nome: "Oferta", estereotipo: "tabela ofertas", ...AZUL,
      atributos: [est("+ MAX_VAGAS : int = 60"), est("+ MIN_ALUNOS : int = 3"), "+ vagas : int = 60", "+ status : StatusOferta", "+ ocupadas_final : int [0..1]", "+ /ocupadas : int"],
      metodos: [est("+ listar(opcoes) : Oferta[]"), est("+ buscar(id) : Oferta"), "+ vagasDisponiveis() : int", "+ estaLotada() : boolean", "+ aceitaMatriculas() : boolean", "+ atingiuMinimo() : boolean", "+ inscritos() : int", "+ alunos() : AlunoMatriculado[]", "+ salvar() : Oferta", "+ excluir() : void"] },
    matricula: { nome: "Matricula", estereotipo: "tabela matriculas", ...AZUL,
      atributos: [est("+ LIMITES = { obrigatoria: 4, optativa: 2 }"), "+ tipo : TipoMatricula", "+ status : StatusMatricula", "+ promovida : boolean", "+ criada_em : datetime"],
      metodos: [est("+ doAluno(alunoId, curriculoId) : Matricula[]"), est("+ contar(matriculas, tipo) : int"), est("+ matricular(aluno, oferta, tipo, curriculo) : Matricula"), "+ cancelar(curriculo) : Matricula"] },
    curriculo: { nome: "Curriculo", estereotipo: "tabela curriculos", ...AZUL,
      atributos: ["+ semestre : string", "+ inicio_matricula : date", "+ fim_matricula : date", "+ status : StatusCurriculo"],
      metodos: [est("+ listar() : Curriculo[]"), est("+ atual() : Curriculo"), "+ periodoAberto(data) : boolean", "+ prazoTerminou(data) : boolean", "+ situacao(data) : string", "+ ofertas() : Oferta[]", "+ abrirPeriodo() : Curriculo", "+ encerrarPeriodo() : Resultado", "+ validar() : void", "+ excluir() : void"] },
    notificacao: { nome: "NotificacaoCobranca", estereotipo: "tabela notificacoes_cobranca", ...LARANJA,
      atributos: ["+ tipo : TipoNotificacao", "+ total_creditos : int", "+ disciplinas : ItemCobranca[]", "+ criada_em : datetime"],
      metodos: [est("+ listar(opcoes) : NotificacaoCobranca[]")] }
  };

  // Linha 1: sessao (login) e Registro
  const sessao = add(u.classe(40, 110, { nome: "sessao", estereotipo: "«module» js/gestao/sessao.js", ...CINZA,
    atributos: ["- atual : Usuario [0..1]"],
    metodos: ["+ entrar(email, senha) : Usuario", "+ restaurar() : Usuario", "+ sair() : void", "+ usuarioAtual() : Usuario", "+ papel() : Papel"] }));
  const nSenha = u.nota(sessao.dir + 40, 120, "A senha não fica em perfis: o login\né feito pelo Supabase Auth (auth.users);\nperfis.id = auth.users.id", { tamanho: 14 });
  els.push(...nSenha.els);
  els.push(u.linha([[sessao.dir, 160], [nSenha.x, 160]], { tracejado: true, cor: "#e67700", espessura: 1.5 }));

  const registro = add(u.classe(0, 110, { nome: "Registro", estereotipo: "«abstract»", ...CINZA,
    atributos: ["# id : int | uuid", est("+ TABELA : string"), est("+ CAMPOS : string[]"), est("+ MENSAGEM_DUPLICADO : string")],
    metodos: [est("+ listar(opcoes) : Registro[]"), est("+ buscar(id) : Registro"), "+ dados() : object", "+ validar() : void", "+ salvar() : Registro", "+ excluir() : void"] }));

  // Linha 2: entidades persistidas
  const Y2 = 560, GAP = 95;
  const ordem = ["usuario", "curso", "disciplina", "oferta", "matricula", "curriculo", "notificacao"];
  const c = {};
  let x = 40;
  for (const k of ordem) { c[k] = add(u.classe(x, Y2, defs[k])); x += c[k].w + GAP; }
  const larguraTotal = x - GAP;
  const dxReg = (40 + larguraTotal) / 2 - registro.w / 2 - registro.x;
  for (const e of registro.els) { if (e.pontos) e.pontos = e.pontos.map(([a, b]) => [a + dxReg, b]); else e.x += dxReg; }
  registro.x += dxReg; registro.cx += dxReg;

  // sessao → Usuario (usuário logado)
  els.push(u.linha([[sessao.cx, sessao.base], [sessao.cx, Y2]], { cor: CORES.traco, espessura: 1.5 }));
  els.push(u.texto(sessao.cx + 8, sessao.base + 4, "0..1", { cor: "#343a40" }));
  els.push(u.texto(sessao.cx + 8, Y2 - 24, "usuário logado", { tamanho: 14, cor: "#495057" }));

  // Generalização Registro ← entidades (barramento)
  const bus = Y2 - 50;
  for (const k of ordem.slice(1)) els.push(u.linha([[c[k].cx, Y2], [c[k].cx, bus]], { cor: CORES.tracoSuave, espessura: 1.5 }));
  els.push(u.linha([[c.usuario.dir - 40, Y2], [c.usuario.dir - 40, bus]], { cor: CORES.tracoSuave, espessura: 1.5 }));
  els.push(u.linha([[c.usuario.dir - 40, bus], [c.notificacao.cx, bus]], { cor: CORES.tracoSuave, espessura: 1.5 }));
  els.push(u.seta([[registro.cx, bus], [registro.cx, registro.base]], { fim: "triangle_outline", cor: CORES.tracoSuave, espessura: 1.5 }));

  const multi = (x, y, t) => els.push(u.texto(x, y, t, { tamanho: 15, cor: "#343a40" }));
  const vizinhos = (a, b, ya, ma, mb, nome) => {
    els.push(u.linha([[a.dir, ya], [b.x, ya]], { cor: CORES.traco, espessura: 1.5 }));
    multi(a.dir + 6, ya - 24, ma);
    els.push(u.texto(b.x - 6, ya - 24, mb, { tamanho: 15, cor: "#343a40", alinhar: "right" }));
    if (nome) els.push(u.texto((a.dir + b.x) / 2, ya + 6, nome, { tamanho: 14, cor: "#495057", alinhar: "center" }));
  };
  vizinhos(c.curso, c.disciplina, Y2 + 80, "1", "0..*", "possui");
  vizinhos(c.disciplina, c.oferta, Y2 + 80, "1", "0..*", "é ofertada");
  vizinhos(c.oferta, c.matricula, Y2 + 80, "1", "0..60", "recebe");
  vizinhos(c.curriculo, c.notificacao, Y2 + 80, "1", "0..*", "refere-se");

  // Linha 3
  const baseLinha2 = Math.max(...ordem.map(k => c[k].base));
  const canal = baseLinha2 + 50;
  const Y3 = canal + 7 * 30 + 90;
  const aluno = add(u.classe(40, Y3, { nome: "Aluno", estereotipo: "papel = aluno", ...ROXO,
    atributos: ["+ matricula : string", "+ curso_id : int  {só aluno; nulo em perfis}"],
    metodos: ["+ validar() : void", "+ salvar() : Aluno", "+ minhasMatriculas(curriculo) : Matricula[]", "+ matricular(oferta, tipo, curriculo) : Matricula", "+ cancelarMatricula(matricula, curriculo) : Matricula", "+ confirmarInscricao(curriculo) : NotificacaoCobranca", "+ excluir() : void"] }));
  const professor = add(u.classe(aluno.dir + 70, Y3, { nome: "Professor", estereotipo: "papel = professor", ...VERDE, atributos: [],
    metodos: ["+ ofertas() : Oferta[]", "+ alunosDaOferta(oferta) : AlunoMatriculado[]", "+ validar() : void", "+ excluir() : void"] }));
  const secretaria = add(u.classe(professor.dir + 70, Y3, { nome: "Secretaria", estereotipo: "papel = secretaria", ...ROXO, atributos: [],
    metodos: ["+ gerarCurriculo(dados) : Curriculo", "+ abrirPeriodo(curriculo) : Curriculo", "+ encerrarPeriodo(curriculo) : Resultado", "+ validar() : void"] }));
  const sistema = add(u.classe(c.notificacao.x, Y3 + 40, { nome: "SistemaCobrancas", estereotipo: "«sistema externo, simulado»", ...LARANJA, atributos: [],
    metodos: [est("+ itensDoSemestre(aluno, curriculo) : ItemCobranca[]"), est("+ ultimaNotificacao(aluno, curriculo) : NotificacaoCobranca"), est("+ situacao(aluno, curriculo) : SituacaoInscricao"), est("+ notificar(aluno, curriculo) : NotificacaoCobranca")] }));

  const bus2 = Y3 - 40;
  for (const s of [aluno, professor, secretaria]) els.push(u.linha([[s.cx, Y3], [s.cx, bus2]], { cor: CORES.tracoSuave, espessura: 1.5 }));
  els.push(u.linha([[Math.min(aluno.cx, c.usuario.cx), bus2], [secretaria.cx, bus2]], { cor: CORES.tracoSuave, espessura: 1.5 }));
  els.push(u.seta([[c.usuario.cx, bus2], [c.usuario.cx, c.usuario.base]], { fim: "triangle_outline", cor: CORES.tracoSuave, espessura: 1.5 }));

  // Enumerações e tipos de dados
  const X0 = secretaria.dir + 110;
  const posicionar = (cls, dx, dy) => {
    for (const e of cls.els) { if (e.pontos) e.pontos = e.pontos.map(([a, b]) => [a + dx, b + dy]); else { e.x += dx; e.y += dy; } }
    cls.x += dx; cls.y += dy; cls.dir += dx; cls.base += dy;
    return cls;
  };
  const enums = [
    ["Papel", ["secretaria", "aluno", "professor"]],
    ["StatusCurriculo", ["planejado", "aberto", "encerrado"]],
    ["StatusOferta", ["aberta", "ativa", "cancelada"]],
    ["TipoMatricula", ["obrigatoria", "optativa"]],
    ["StatusMatricula", ["ativa", "cancelada"]],
    ["TipoNotificacao", ["inscricao", "atualizacao", "fechamento"]]
  ];
  let ex = X0, ey = Y3, alt = 0;
  enums.forEach(([nome, valores], i) => {
    const e = add(posicionar(u.enumeracao(0, 0, nome, valores), ex, ey));
    alt = Math.max(alt, e.h); ex = e.dir + 40;
    if (i % 3 === 2) { ex = X0; ey += alt + 40; alt = 0; }
  });
  const tipos = [
    ["AlunoMatriculado", ["+ matricula : Matricula", "+ aluno : Usuario"]],
    ["Resultado", ["+ ativas : int", "+ canceladas : int", "+ promovidas : int", "+ notificadas : int"]],
    ["ItemCobranca", ["+ codigo : string", "+ nome : string", "+ creditos : int", "+ tipo : TipoMatricula"]],
    ["SituacaoInscricao", ["+ itens : ItemCobranca[]", "+ total : int", "+ ultima : NotificacaoCobranca", "+ desatualizada : boolean"]]
  ];
  ex = 40;
  const Y4 = Math.max(aluno.base, ey) + 70;
  for (const [nome, attrs] of tipos) {
    const t = add(u.classe(ex, Y4, { nome, estereotipo: "«datatype»", fundo: CORES.teal, cor: "#0c8599", atributos: attrs, metodos: [] }));
    t.els.splice(t.els.findIndex(e => e.id.startsWith("div")), 1);
    t.els[0].h -= 31;
    ex = t.dir + 50;
  }

  // Associações longas pelo canal entre as linhas 2 e 3
  const via = (k, de, para, mDe, mPara, nome, o = {}) => {
    const yy = canal + k * 30;
    els.push(u.linha([[de[0], de[1]], [de[0], yy], [para[0], yy], [para[0], para[1]]], { cor: o.cor ?? CORES.traco, espessura: 1.5, tracejado: o.tracejado }));
    if (o.seta) els.push(u.seta([[para[0], para[1] + (para[1] > yy ? -22 : 22)], [para[0], para[1]]], { cor: o.cor ?? CORES.traco, espessura: 1.5 }));
    if (mDe) multi(de[0] + 6, de[1] + (de[1] > yy ? -24 : 4), mDe);
    if (mPara) multi(para[0] + 6, para[1] + (para[1] > yy ? -24 : 4), mPara);
    if (nome) els.push(u.texto(o.xNome ?? (de[0] + para[0]) / 2, yy - 20, nome, { tamanho: 14, cor: o.cor ?? "#495057", alinhar: "center" }));
  };
  const em = (cls, f) => cls.x + cls.w * f;
  via(0, [em(c.oferta, 0.7), c.oferta.base], [em(c.curriculo, 0.3), c.curriculo.base], "0..*", "", "compõe o currículo", { xNome: (c.matricula.dir + c.curriculo.x) / 2 });
  els.push({ tipo: "losango", id: u.id("comp"), x: em(c.curriculo, 0.3) - 8, y: c.curriculo.base, w: 16, h: 26, fundo: "#1e1e1e", cor: "#1e1e1e", aspereza: 0 });
  multi(em(c.curriculo, 0.3) + 14, c.curriculo.base + 26, "1");
  via(1, [em(aluno, 0.15), Y3], [em(c.curso, 0.5), c.curso.base], "0..*", "1", "cursa", { xNome: em(c.curso, 0.5) - 60 });
  via(2, [em(aluno, 0.35), Y3], [em(c.matricula, 0.5), c.matricula.base], "1", "0..*", "faz", { xNome: em(c.disciplina, 0.5) });
  via(3, [em(professor, 0.5), Y3], [em(c.oferta, 0.3), c.oferta.base], "1", "0..*", "leciona");
  via(4, [em(aluno, 0.6), Y3], [em(c.notificacao, 0.3), c.notificacao.base], "1", "0..*", "cobranças do aluno", { xNome: em(c.curriculo, 0.5) });
  via(5, [em(secretaria, 0.5), Y3], [em(c.curriculo, 0.7), c.curriculo.base], "", "", "«gera / abre / encerra»", { tracejado: true, seta: true, cor: CORES.tracoRoxo, xNome: em(c.matricula, 0.5) });
  via(6, [em(aluno, 0.85), Y3], [em(sistema, 0.15), sistema.y], "", "", "«usa» notificar()", { tracejado: true, seta: true, cor: CORES.tracoLaranja, xNome: em(c.curriculo, 0.75) });

  els.push(u.seta([[em(c.notificacao, 0.75), sistema.y], [em(c.notificacao, 0.75), c.notificacao.base]], { tracejado: true, espessura: 1.5, cor: CORES.tracoLaranja, rotulo: { texto: "«cria»", em: [em(c.notificacao, 0.75) + 40, (sistema.y + c.notificacao.base) / 2], tamanho: 14 } }));

  // Restrição do enunciado (OCL) ligada à associação Aluno–Matricula
  const nLimite = u.nota(registro.x + registro.w + 50, 110, "context Aluno inv (em cada currículo):\n  matriculas→select(ativa e obrigatoria)→size() ≤ 4\n  matriculas→select(ativa e optativa)→size() ≤ 2\ncontext Oferta inv: ocupadas ≤ vagas ≤ 60\ncontext Oferta inv: status = ativa implica ocupadas_final ≥ 3", { tamanho: 14 });
  els.push(...nLimite.els);

  return els;
}
