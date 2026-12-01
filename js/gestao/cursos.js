import { Registro, exigir, texto } from "./registro.js";
import { tabela } from "../dados/banco.js";
import { Disciplina } from "./disciplinas.js";

export class Curso extends Registro {
  static TABELA = "cursos";
  static CAMPOS = ["nome", "creditos"];
  static MENSAGEM_DUPLICADO = "Já existe um curso com esse nome.";

  constructor(dados = {}) {
    super(dados);
    this.nome = dados.nome ?? "";
    this.creditos = dados.creditos ?? null;
  }

  static listar() {
    return super.listar({ ordem: "nome" });
  }

  validar() {
    this.nome = texto(this.nome);
    this.creditos = Number(this.creditos);
    exigir(this.nome.length >= 3, "Informe o nome do curso (mínimo de 3 letras).");
    exigir(Number.isInteger(this.creditos) && this.creditos > 0, "O número de créditos do curso deve ser um inteiro maior que zero.");
  }

  disciplinas() {
    return Disciplina.listar({ filtro: { curso_id: this.id } });
  }

  async excluir() {
    const [disciplinas, alunos] = await Promise.all([
      tabela("disciplinas").listar({ filtro: { curso_id: this.id } }),
      tabela("perfis").listar({ filtro: { curso_id: this.id } })
    ]);
    exigir(!disciplinas.length, `O curso tem ${disciplinas.length} disciplina(s). Exclua ou mova as disciplinas antes.`);
    exigir(!alunos.length, `O curso tem ${alunos.length} aluno(s) vinculados.`);
    await super.excluir();
  }
}
