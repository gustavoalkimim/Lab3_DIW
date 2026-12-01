// Aluno: matrículas por semestre, resultado do encerramento e cobranças enviadas
import { cabecalho, selo, esc, vazio, carregando, dataHora, plural, porId } from "./ui.js";
import { Curriculo } from "../gestao/curriculos.js";
import { Oferta } from "../gestao/ofertas.js";
import { Disciplina } from "../gestao/disciplinas.js";
import { Matricula } from "../gestao/matriculas.js";
import { NotificacaoCobranca } from "../gestao/cobrancas.js";

export async function telaHistorico(area, aluno) {
  area.innerHTML = cabecalho("Histórico") + carregando();
  const [curriculos, disciplinas, matriculas, notificacoes] = await Promise.all([
    Curriculo.listar(), Disciplina.listar(),
    Matricula.listar({ filtro: { aluno_id: aluno.id } }),
    NotificacaoCobranca.listar({ filtro: { aluno_id: aluno.id } })
  ]);
  const ofertas = matriculas.length ? await Oferta.listar({ filtro: { id: matriculas.map(m => m.oferta_id) } }) : [];
  const discs = porId(disciplinas);
  const ofertasPorId = porId(ofertas);

  const semestres = curriculos
    .map(c => ({
      curriculo: c,
      itens: matriculas.filter(m => String(ofertasPorId.get(String(m.oferta_id))?.curriculo_id) === String(c.id))
        .sort((a, b) => String(discs.get(String(ofertasPorId.get(String(a.oferta_id)).disciplina_id))?.codigo).localeCompare(String(discs.get(String(ofertasPorId.get(String(b.oferta_id)).disciplina_id))?.codigo))),
      avisos: notificacoes.filter(n => String(n.curriculo_id) === String(c.id))
    }))
    .filter(s => s.itens.length || s.avisos.length);

  // Resultado visível da matrícula depois do encerramento do período
  const resultado = (m, oferta) => {
    if (m.status === "cancelada") return oferta.status === "cancelada" ? selo("cancelada", "Disciplina cancelada") : selo("matricula_cancelada", "Cancelada por você");
    if (oferta.status === "ativa") return selo("ativa", "Vai ocorrer");
    return selo("aberta", "Aguardando encerramento");
  };

  area.innerHTML = cabecalho("Histórico", "Suas matrículas em cada semestre e o que foi enviado ao sistema de cobranças.") +
    (semestres.length ? semestres.map(({ curriculo, itens, avisos }) => `
      <section class="secao" aria-labelledby="sem-${curriculo.id}">
        <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
          <h2 id="sem-${curriculo.id}" class="h4 mb-0">Semestre ${esc(curriculo.semestre)}</h2>
          ${selo(curriculo.situacao())}
        </div>
        <div class="card painel">
          ${itens.length ? `<div class="table-responsive"><table class="table align-middle mb-0">
            <thead><tr><th scope="col">Disciplina</th><th scope="col">Tipo</th><th scope="col">Créditos</th><th scope="col">Resultado</th></tr></thead>
            <tbody>${itens.map(m => {
              const oferta = ofertasPorId.get(String(m.oferta_id));
              const d = discs.get(String(oferta.disciplina_id)) || {};
              return `<tr><td><strong>${esc(d.codigo)}</strong> · ${esc(d.nome)}</td><td>${selo(m.tipo)}${m.promovida ? " " + selo("promovida") : ""}</td><td>${d.creditos ?? "—"}</td><td>${resultado(m, oferta)}</td></tr>`;
            }).join("")}</tbody></table></div>` : ""}
          <div class="painel-corpo borda-topo">
            <h3 class="h6">Cobranças</h3>
            ${avisos.length ? `<ul class="lista-curta mb-0">${avisos.map(n => `<li>${selo(n.tipo)} ${dataHora(n.criada_em)} · ${plural(n.total_creditos, "crédito", "créditos")}</li>`).join("")}</ul>`
              : `<p class="texto-3 small mb-0">Nenhuma notificação enviada ainda neste semestre.</p>`}
            ${avisos.some(n => n.tipo === "fechamento") ? `<p class="small texto-2 mt-2 mb-0">O <strong>fechamento</strong> é o valor final, enviado pelo sistema quando o período foi encerrado.</p>` : ""}
          </div>
        </div>
      </section>`).join("")
    : `<div class="card painel">${vazio("Você ainda não se matriculou em nenhuma disciplina.", "clock-history", "Sem histórico")}</div>`);
}
