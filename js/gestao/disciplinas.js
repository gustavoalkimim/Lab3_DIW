import { Registro, exigir, texto } from "./registro.js";
import { tabela } from "../dados/banco.js";

export class Disciplina extends Registro {
  static TABELA = "disciplinas";
  static CAMPOS = ["codigo", "nome", "creditos", "curso_id"];
  static MENSAGEM_DUPLICADO = "Já existe uma disciplina com esse código.";

  constructor(dados = {}) {
    super(dados);
    this.codigo = dados.codigo ?? "";
    this.nome = dados.nome ?? "";
    this.creditos = dados.creditos ?? null;
    this.curso_id = dados.curso_id ?? null;
  }

  static listar(opcoes = {}) {
    return super.listar({ ordem: "codigo", ...opcoes });
  }

  validar() {
    this.codigo = texto(this.codigo).toUpperCase();
    this.nome = texto(this.nome);
    this.creditos = Number(this.creditos);
    this.curso_id = Number(this.curso_id) || null;
    exigir(/^[A-Z0-9]{2,12}$/.test(this.codigo), "O código deve ter de 2 a 12 letras ou números, sem espaços.");
    exigir(this.nome.length >= 3, "Informe o nome da disciplina (mínimo de 3 letras).");
    exigir(Number.isInteger(this.creditos) && this.creditos >= 1 && this.creditos <= 12, "Os créditos da disciplina devem ser um inteiro de 1 a 12.");
    exigir(this.curso_id, "Escolha o curso da disciplina.");
  }

  async salvar() {
    this.validar();
    const mudou = this.id !== null && (Number(this.original.creditos) !== this.creditos || Number(this.original.curso_id) !== this.curso_id);
    if (mudou) {
      const ofertas = await tabela("ofertas").listar({ filtro: { disciplina_id: this.id } });
      exigir(!ofertas.length, "A disciplina já foi ofertada: créditos e curso não podem mudar (alteraria cobranças e matrículas). Crie outra disciplina.");
    }
    return super.salvar();
  }

  async excluir() {
    const ofertas = await tabela("ofertas").listar({ filtro: { disciplina_id: this.id } });
    exigir(!ofertas.length, "A disciplina já foi ofertada em um currículo e não pode ser excluída.");
    await super.excluir();
  }
}
