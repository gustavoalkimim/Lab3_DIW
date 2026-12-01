// Professor: consulta os alunos matriculados em cada disciplina que leciona
import { $, cabecalho, selo, situacaoOferta, ocupacao, esc, vazio, carregando, plural, porId, comBotao } from "./ui.js";
import { Curriculo } from "../gestao/curriculos.js";
import { Disciplina } from "../gestao/disciplinas.js";
import { tabelaAlunos } from "./telaCurriculos.js";

export async function telaTurmas(area, professor) {
  area.innerHTML = cabecalho("Minhas turmas") + carregando();
  const [ofertas, curriculos, disciplinas] = await Promise.all([professor.ofertas(), Curriculo.listar(), Disciplina.listar()]);
  const discs = porId(disciplinas);

  const grupos = curriculos
    .map(c => ({ curriculo: c, ofertas: ofertas.filter(o => String(o.curriculo_id) === String(c.id)) }))
    .filter(g => g.ofertas.length);

  area.innerHTML = cabecalho("Minhas turmas", "Escolha uma disciplina para ver os alunos matriculados.") +
    (grupos.length ? grupos.map(({ curriculo, ofertas: lista }) => `
      <section class="secao" aria-labelledby="sem-${curriculo.id}">
        <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
          <h2 id="sem-${curriculo.id}" class="h4 mb-0">Semestre ${esc(curriculo.semestre)}</h2>
          ${selo(curriculo.situacao())}
        </div>
        <div class="grade-cartoes">${lista.map(o => {
          const d = discs.get(String(o.disciplina_id)) || {};
          return `<article class="card painel cartao">
            <div class="painel-corpo">
              <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                <div><span class="codigo">${esc(d.codigo)}</span><h3 class="h6 mb-0">${esc(d.nome)}</h3></div>
                ${selo(situacaoOferta(o))}
              </div>
              <p class="small texto-3 mb-3">${plural(d.creditos, "crédito", "créditos")}</p>
              ${ocupacao(o)}
              <button class="btn btn-sm btn-outline-primary mt-3" data-turma="${o.id}" aria-controls="turma-detalhe">
                <i class="bi bi-people" aria-hidden="true"></i>Ver ${plural(o.ocupadas, "aluno", "alunos")}</button>
            </div>
          </article>`;
        }).join("")}</div>
      </section>`).join("") + `<section id="turma-detalhe" class="secao" aria-live="polite"></section>`
    : `<div class="card painel">${vazio("Você ainda não é responsável por nenhuma disciplina ofertada.", "person-video3", "Nenhuma turma")}</div>`);

  area.querySelectorAll("[data-turma]").forEach(b => b.onclick = () => comBotao(b, async () => {
    const oferta = ofertas.find(o => String(o.id) === b.dataset.turma);
    const d = discs.get(String(oferta.disciplina_id)) || {};
    const lista = await professor.alunosDaOferta(oferta);
    const destino = $("#turma-detalhe", area);
    destino.innerHTML = `<div class="card painel"><div class="painel-cabecalho"><h2 class="h5 mb-0">${esc(d.codigo)} · ${esc(d.nome)}</h2></div>
      <div class="painel-corpo">${tabelaAlunos(lista, oferta)}</div></div>`;
    destino.scrollIntoView({ behavior: "smooth", block: "start" });
  }));
}
