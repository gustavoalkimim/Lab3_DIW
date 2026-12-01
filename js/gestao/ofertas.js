import { Registro, exigir } from "./registro.js";
import { tabela, rpc } from "../dados/banco.js";

export class Oferta extends Registro {
  static TABELA = "ofertas";
  static CAMPOS = ["curriculo_id", "disciplina_id", "professor_id", "vagas", "status"];
  static MENSAGEM_DUPLICADO = "Esta disciplina já está neste currículo.";
  static MAX_VAGAS = 60;
  static MIN_ALUNOS = 3;

  constructor(dados = {}) {
    super(dados);
    this.curriculo_id = dados.curriculo_id ?? null;
    this.disciplina_id = dados.disciplina_id ?? null;
    this.professor_id = dados.professor_id ?? null;
    this.vagas = dados.vagas ?? Oferta.MAX_VAGAS;
    this.status = dados.status ?? "aberta";
    this.ocupadas_final = dados.ocupadas_final ?? null;
    this.ocupadas = dados.ocupadas ?? 0;
  }

  static async listar(opcoes = {}) {
    const [ofertas, ocupacao] = await Promise.all([super.listar(opcoes), rpc("vagas_ocupadas")]);
    const porOferta = new Map(ocupacao.map(o => [String(o.oferta_id), Number(o.ocupadas)]));
    for (const oferta of ofertas) oferta.ocupadas = porOferta.get(String(oferta.id)) || 0;
    return ofertas;
  }

  static async buscar(id) {
    const [oferta] = await Oferta.listar({ filtro: { id } });
    return oferta ?? null;
  }

  vagasDisponiveis() {
    return Math.max(0, this.vagas - this.ocupadas);
  }

  estaLotada() {
    return this.ocupadas >= this.vagas;
  }

  aceitaMatriculas() {
    return this.status === "aberta" && !this.estaLotada();
  }

  atingiuMinimo() {
    return this.ocupadas >= Oferta.MIN_ALUNOS;
  }

  validar() {
    this.vagas = Number(this.vagas);
    this.curriculo_id = Number(this.curriculo_id) || null;
    this.disciplina_id = Number(this.disciplina_id) || null;
    exigir(this.curriculo_id, "Oferta sem currículo.");
    exigir(this.disciplina_id, "Escolha a disciplina.");
    exigir(this.professor_id, "Escolha o professor responsável.");
    exigir(Number.isInteger(this.vagas) && this.vagas >= 1 && this.vagas <= Oferta.MAX_VAGAS, `As vagas devem ser um inteiro de 1 a ${Oferta.MAX_VAGAS}.`);
  }

  inscritos() {
    return this.ocupadas_final ?? this.ocupadas;
  }

  async salvar() {
    this.validar();
    const professor = await tabela("perfis").buscar(this.professor_id);
    exigir(professor?.papel === "professor", "O responsável pela disciplina precisa ser um professor.");
    return super.salvar();
  }

  async alunos() {
    const matriculas = await tabela("matriculas").listar({ filtro: { oferta_id: this.id, status: "ativa" } });
    if (!matriculas.length) return [];
    const perfis = await tabela("perfis").listar({ filtro: { id: matriculas.map(m => m.aluno_id) } });
    const porId = new Map(perfis.map(p => [String(p.id), p]));
    return matriculas
      .map(m => ({ matricula: m, aluno: porId.get(String(m.aluno_id)) || { nome: "Aluno sem acesso", matricula: "—", email: "" } }))
      .sort((a, b) => a.aluno.nome.localeCompare(b.aluno.nome, "pt-BR"));
  }

  async excluir() {
    const matriculas = await tabela("matriculas").listar({ filtro: { oferta_id: this.id } });
    exigir(!matriculas.length, "Esta disciplina já recebeu matrículas e não pode ser retirada do currículo.");
    await super.excluir();
  }
}
