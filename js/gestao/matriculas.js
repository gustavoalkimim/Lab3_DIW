import { Registro, exigir } from "./registro.js";
import { Oferta } from "./ofertas.js";
import { Disciplina } from "./disciplinas.js";
import { tabela } from "../dados/banco.js";

export class Matricula extends Registro {
  static TABELA = "matriculas";
  static CAMPOS = ["aluno_id", "oferta_id", "tipo", "status"];
  // 4 disciplinas como 1ª opção (obrigatórias) + 2 alternativas (optativas) por semestre
  static LIMITES = { obrigatoria: 4, optativa: 2 };

  constructor(dados = {}) {
    super(dados);
    this.aluno_id = dados.aluno_id ?? null;
    this.oferta_id = dados.oferta_id ?? null;
    this.tipo = dados.tipo ?? "obrigatoria"; // obrigatoria | optativa
    this.status = dados.status ?? "ativa";   // ativa | cancelada
    this.promovida = dados.promovida ?? false; // optativa que assumiu o lugar de uma obrigatória cancelada
    this.criada_em = dados.criada_em ?? null;
  }

  // Matrículas do aluno nas ofertas de um currículo
  static async doAluno(alunoId, curriculoId) {
    const ofertas = await tabela("ofertas").listar({ filtro: { curriculo_id: curriculoId } });
    if (!ofertas.length) return [];
    return Matricula.listar({ filtro: { aluno_id: alunoId, oferta_id: ofertas.map(o => o.id) }, ordem: "criada_em" });
  }

  static contar(matriculas, tipo) {
    return matriculas.filter(m => m.status === "ativa" && m.tipo === tipo).length;
  }

  static async matricular(aluno, oferta, tipo, curriculo) {
    exigir(Matricula.LIMITES[tipo], "Tipo de matrícula inválido.");
    exigir(curriculo.periodoAberto(), `Fora do período de matrículas do semestre ${curriculo.semestre}.`);
    exigir(String(oferta.curriculo_id) === String(curriculo.id), "A disciplina não pertence a este semestre.");

    const [atual, disciplina, minhas] = await Promise.all([
      Oferta.buscar(oferta.id),
      Disciplina.buscar(oferta.disciplina_id),
      Matricula.doAluno(aluno.id, curriculo.id)
    ]);
    exigir(atual, "Disciplina não encontrada.");
    exigir(String(disciplina?.curso_id) === String(aluno.curso_id), "A disciplina não pertence ao seu curso.");
    exigir(atual.status === "aberta", "Esta disciplina não está recebendo matrículas.");

    const existente = minhas.find(m => String(m.oferta_id) === String(oferta.id));
    exigir(existente?.status !== "ativa", "Você já está matriculado nesta disciplina.");
    exigir(!atual.estaLotada(), `Turma lotada: as matrículas desta disciplina foram encerradas (${atual.vagas} vagas).`);

    const limite = Matricula.LIMITES[tipo];
    const rotulo = tipo === "obrigatoria" ? "obrigatórias" : "optativas";
    exigir(Matricula.contar(minhas, tipo) < limite, `Limite atingido: no máximo ${limite} disciplinas ${rotulo} por semestre.`);

    if (existente) { // reativa uma matrícula cancelada antes
      existente.tipo = tipo;
      existente.status = "ativa";
      return existente.salvar();
    }
    return new Matricula({ aluno_id: aluno.id, oferta_id: oferta.id, tipo }).salvar();
  }

  async cancelar(curriculo) {
    exigir(this.status === "ativa", "Esta matrícula já está cancelada.");
    exigir(curriculo.periodoAberto(), `O cancelamento só pode ser feito durante o período de matrículas do semestre ${curriculo.semestre}.`);
    this.status = "cancelada";
    return this.salvar();
  }
}
