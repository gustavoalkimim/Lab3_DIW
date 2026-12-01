import { Registro, exigir } from "./registro.js";
import { Matricula } from "./matriculas.js";
import { tabela } from "../dados/banco.js";

// Mensagem enviada ao Sistema de Cobranças
export class NotificacaoCobranca extends Registro {
  static TABELA = "notificacoes_cobranca";
  static CAMPOS = ["aluno_id", "curriculo_id", "tipo", "total_creditos", "disciplinas"];

  constructor(dados = {}) {
    super(dados);
    this.aluno_id = dados.aluno_id ?? null;
    this.curriculo_id = dados.curriculo_id ?? null;
    this.tipo = dados.tipo ?? "inscricao"; // inscricao | atualizacao | fechamento (enviada pelo encerramento)
    this.total_creditos = dados.total_creditos ?? 0;
    this.disciplinas = dados.disciplinas ?? []; // [{ codigo, nome, creditos, tipo }]
    this.criada_em = dados.criada_em ?? null;
  }

  static listar(opcoes = {}) {
    return super.listar({ ordem: ["criada_em", "desc"], ...opcoes });
  }
}

// Sistema externo de cobranças. O Sistema de Matrículas o notifica gravando uma NotificacaoCobranca.
export class SistemaCobrancas {
  // Disciplinas que serão cobradas: as matrículas ativas do aluno no semestre
  static async itensDoSemestre(aluno, curriculo) {
    const matriculas = (await Matricula.doAluno(aluno.id, curriculo.id)).filter(m => m.status === "ativa");
    if (!matriculas.length) return [];
    const ofertas = await tabela("ofertas").listar({ filtro: { id: matriculas.map(m => m.oferta_id) } });
    const disciplinas = await tabela("disciplinas").listar({ filtro: { id: ofertas.map(o => o.disciplina_id) } });
    return matriculas.map(m => {
      const oferta = ofertas.find(o => String(o.id) === String(m.oferta_id));
      const d = disciplinas.find(x => String(x.id) === String(oferta?.disciplina_id)) || {};
      return { codigo: d.codigo, nome: d.nome, creditos: Number(d.creditos) || 0, tipo: m.tipo };
    }).sort((a, b) => String(a.codigo).localeCompare(String(b.codigo)));
  }

  static async ultimaNotificacao(aluno, curriculo) {
    const [ultima] = await NotificacaoCobranca.listar({ filtro: { aluno_id: aluno.id, curriculo_id: curriculo.id } });
    return ultima ?? null;
  }

  // Situação da inscrição: confirmada? mudou depois da última notificação?
  static async situacao(aluno, curriculo) {
    const [itens, ultima] = await Promise.all([
      SistemaCobrancas.itensDoSemestre(aluno, curriculo),
      SistemaCobrancas.ultimaNotificacao(aluno, curriculo)
    ]);
    const assinatura = lista => lista.map(i => `${i.codigo}:${i.tipo}`).sort().join("|");
    return {
      itens,
      total: itens.reduce((soma, i) => soma + i.creditos, 0),
      ultima,
      desatualizada: Boolean(ultima) && assinatura(itens) !== assinatura(ultima.disciplinas || [])
    };
  }

  static async notificar(aluno, curriculo) {
    exigir(curriculo.periodoAberto(), "A inscrição só pode ser confirmada durante o período de matrículas.");
    const { itens, total, ultima } = await SistemaCobrancas.situacao(aluno, curriculo);
    exigir(itens.length || ultima, "Matricule-se em pelo menos uma disciplina antes de confirmar a inscrição.");
    return new NotificacaoCobranca({
      aluno_id: aluno.id,
      curriculo_id: curriculo.id,
      tipo: ultima ? "atualizacao" : "inscricao",
      total_creditos: total,
      disciplinas: itens
    }).salvar();
  }
}
