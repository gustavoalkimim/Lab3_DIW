// Secretaria: o que o Sistema de Matrículas enviou ao Sistema de Cobranças
import { cabecalho, esc, vazio, carregando, selo, dataHora, plural, porId, $ } from "./ui.js";
import { NotificacaoCobranca } from "../gestao/cobrancas.js";
import { Curriculo } from "../gestao/curriculos.js";
import { Aluno } from "../gestao/usuarios.js";

let filtroCurriculo = "";

export async function telaCobrancas(area) {
  area.innerHTML = cabecalho("Cobranças") + carregando();
  const [notificacoes, curriculos, alunos] = await Promise.all([NotificacaoCobranca.listar(), Curriculo.listar(), Aluno.listar()]);
  const semestres = porId(curriculos);
  const pessoas = porId(alunos);
  const visiveis = notificacoes.filter(n => !filtroCurriculo || String(n.curriculo_id) === filtroCurriculo);

  area.innerHTML = cabecalho("Notificações ao sistema de cobranças",
    "Após o aluno confirmar a inscrição no semestre, o sistema de cobranças é notificado para cobrar as disciplinas.") + `
    <div class="filtros-linha mb-3">
      <select class="form-select filtros-select" id="filtro-semestre" aria-label="Filtrar por semestre">
        <option value="">Todos os semestres</option>
        ${curriculos.map(c => `<option value="${c.id}" ${String(c.id) === filtroCurriculo ? "selected" : ""}>${esc(c.semestre)}</option>`).join("")}
      </select>
    </div>
    ${visiveis.length ? `<div class="card painel"><div class="table-responsive">
      <table class="table align-middle mb-0">
        <thead><tr><th scope="col">Data</th><th scope="col">Aluno</th><th scope="col">Semestre</th><th scope="col">Tipo</th><th scope="col">Disciplinas</th><th scope="col" class="text-end">Créditos</th></tr></thead>
        <tbody>${visiveis.map(n => {
          const aluno = pessoas.get(String(n.aluno_id));
          return `<tr>
            <td class="text-nowrap">${dataHora(n.criada_em)}</td>
            <td>${esc(aluno?.nome || "—")}<br><small class="texto-3">${esc(aluno?.matricula || "")}</small></td>
            <td>${esc(semestres.get(String(n.curriculo_id))?.semestre || "—")}</td>
            <td>${selo(n.tipo)}</td>
            <td><small>${(n.disciplinas || []).map(d => `${esc(d.codigo)} (${d.creditos})`).join(", ") || "Nenhuma (inscrição cancelada)"}</small></td>
            <td class="text-end"><strong>${n.total_creditos}</strong></td>
          </tr>`;
        }).join("")}</tbody>
      </table></div></div>
      <p class="form-text mt-2">${plural(visiveis.length, "notificação", "notificações")}.</p>`
      : `<div class="card painel">${vazio("Nenhum aluno confirmou inscrição ainda.", "receipt", "Sem notificações")}</div>`}`;

  $("#filtro-semestre", area).onchange = e => {
    filtroCurriculo = e.target.value;
    telaCobrancas(area);
  };
}
