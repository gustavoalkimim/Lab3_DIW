# Planejamento — Lab 03: Sistema de Matrículas

> **Documento de planejamento inicial.** Algumas decisões mudaram durante o desenvolvimento e a revisão (por exemplo: a optativa agora assume a vaga de uma obrigatória cancelada, o encerramento é uma função no banco e a cobrança de fechamento é automática). A versão final das decisões está no README.md.

Base: enunciado `DIW_-_LABORATÓRIO_03_-_Sistema_de_Matrículas.pdf` + `..\REFERENCIA_DIW.md`.
Valor: 15 pontos. Stack obrigatória: HTML5 + CSS3 + JavaScript puro, **Bootstrap 5**, **Supabase** (PostgreSQL + Auth) via **supabase-js**.
Pasta de trabalho: `C:\Users\Lucas\Documents\Faculdade\02_Periodo\DIW\Front\lab3`.

Critérios de avaliação: (1) sistema atende aos requisitos; (2) diagrama de classes e de arquitetura batem com o código; (3) modelos atualizados ao longo do projeto (guardar v1 e v2).

---

## 1. Requisitos (checklist do enunciado)

| # | Requisito | Onde vai aparecer |
| --- | --- | --- |
| R1 | Secretaria gera o currículo de cada semestre | Tela "Currículos" (secretaria) |
| R2 | Secretaria mantém disciplinas, professores e alunos (CRUD) | Telas "Disciplinas", "Professores", "Alunos" |
| R3 | Curso: nome, nº de créditos, várias disciplinas | Tela "Cursos" + tabela `cursos` |
| R4 | Aluno: 4 obrigatórias (1ª opção) + 2 optativas (alternativas) | Tela "Minha matrícula" + trigger no banco |
| R5 | Matricular/cancelar só dentro do período de matrículas | Botões desabilitados fora do período + trigger |
| R6 | Disciplina só fica ativa com ≥ 3 alunos no fim do período; senão é cancelada | Ação "Encerrar período" (secretaria) |
| R7 | Máximo de 60 alunos por disciplina; ao atingir, fecha | Contador de vagas + trigger com trava |
| R8 | Ao se inscrever, o sistema de cobranças é notificado | Tabela `notificacoes_cobranca` + tela "Cobranças" |
| R9 | Professor consulta alunos matriculados em cada disciplina | Tela "Minhas turmas" (professor) |
| R10 | Todos os usuários têm senha e fazem login | Supabase Auth + tabela `perfis` com papel |

---

## 2. Decisões que o enunciado não define (registrar no README)

Recomendação para cada uma; mudar se o professor disser outra coisa em aula.

1. **Currículo = oferta do semestre.** `curriculos` (um por semestre, ex.: "2027/1") guarda o período de matrículas (início, fim, status). Cada linha de `ofertas` liga uma disciplina + professor a um currículo. A matrícula é feita na **oferta**, não na disciplina. Assim a mesma disciplina pode existir em vários semestres.
2. **Aluno pertence a um curso** e só vê as ofertas das disciplinas do próprio curso.
3. **"4 obrigatórias + 2 optativas"**: o aluno escolhe, por semestre, **até 4** ofertas como `obrigatoria` (1ª opção) e **até 2** como `optativa` (alternativa). Não precisa preencher tudo. Optativa não substitui obrigatória automaticamente (citar no README como simplificação; ver item "extra" na seção 9).
4. **Fim do período**: não há job automático. A secretaria clica em **"Encerrar período"**, que chama uma função no Postgres (`encerrar_periodo`): oferta com ≥ 3 matrículas ativas → `ativa`; com menos → `cancelada` e as matrículas dela ficam `cancelada`. O currículo passa para `encerrado`.
5. **Sistema de cobranças** é um ator externo simulado: quando o aluno clica em **"Confirmar inscrição"**, é gravada uma linha em `notificacoes_cobranca` (aluno, semestre, disciplinas, total de créditos, data). Cancelamento depois da confirmação gera nova notificação do tipo `atualizacao`. Não inventar preço: a cobrança é pelos créditos.
6. **Quem cria contas**: a secretaria cadastra alunos e professores (com senha inicial). A primeira secretaria é criada à mão no painel do Supabase. Quem se cadastrar sozinho sem perfil não entra no sistema.
7. **Professor por oferta**: uma oferta tem um professor; um professor pode ter várias ofertas.
8. **Disciplina com 60 alunos** fica com status `lotada` (calculado), e o botão "Matricular" some.

---

## 3. Modelo de dados (Supabase / PostgreSQL)

Nomes das colunas = nomes dos atributos no diagrama de classes (snake_case nos dois).

| Tabela | Colunas principais | Restrições |
| --- | --- | --- |
| `perfis` | `id` (= `auth.users.id`), `nome`, `email`, `papel` (`secretaria`/`aluno`/`professor`), `matricula` (aluno), `curso_id` (aluno) | `papel` com `CHECK` |
| `cursos` | `id`, `nome`, `creditos` | `creditos > 0` |
| `disciplinas` | `id`, `codigo`, `nome`, `creditos`, `curso_id` | `codigo` único |
| `curriculos` | `id`, `semestre` ("2027/1"), `inicio_matricula`, `fim_matricula`, `status` (`planejado`/`aberto`/`encerrado`) | `semestre` único; `fim > inicio` |
| `ofertas` | `id`, `curriculo_id`, `disciplina_id`, `professor_id`, `vagas` (60), `status` (`aberta`/`ativa`/`cancelada`) | `UNIQUE(curriculo_id, disciplina_id)`; `vagas <= 60` |
| `matriculas` | `id`, `aluno_id`, `oferta_id`, `tipo` (`obrigatoria`/`optativa`), `status` (`ativa`/`cancelada`), `criada_em` | `UNIQUE(aluno_id, oferta_id)` |
| `notificacoes_cobranca` | `id`, `aluno_id`, `curriculo_id`, `tipo` (`inscricao`/`atualizacao`), `total_creditos`, `disciplinas` (jsonb), `criada_em` | — |

**Regras reforçadas no banco** (o JS também valida, para dar mensagem amigável):
- Trigger `antes de inserir/reativar matrícula`: currículo `aberto` e data de hoje dentro do período; oferta `aberta`; menos de 60 matrículas ativas (com `SELECT ... FOR UPDATE` na oferta para dois alunos não pegarem a 60ª vaga ao mesmo tempo); aluno com < 4 obrigatórias / < 2 optativas ativas no semestre.
- Trigger `antes de cancelar`: só dentro do período.
- Funções `SECURITY DEFINER`: `vagas_ocupadas(oferta)` (o aluno não enxerga matrículas dos outros por causa do RLS, então a contagem tem de vir de função) e `encerrar_periodo(curriculo)`.

**Row Level Security (ligar em todas as tabelas):**
- Função auxiliar `papel_atual()` lê `perfis.papel` do `auth.uid()`.
- Secretaria: lê e escreve tudo.
- Aluno: lê cursos, disciplinas, currículos, ofertas; lê/insere/atualiza só as próprias `matriculas` e `notificacoes_cobranca`; lê o próprio perfil.
- Professor: lê as próprias ofertas e as matrículas dessas ofertas, e o nome/matrícula dos alunos delas.

Guardar o SQL em `supabase/schema.sql`, `supabase/policies.sql` e `supabase/seed.sql` (versionado no repo, para quem clonar recriar o banco).

---

## 4. Diagramas UML (PlantUML → SVG, em `docs/modelos/v1` e depois `v2`)

**Casos de uso** — atores: Secretaria, Aluno, Professor, Sistema de Cobranças (externo); generalização "Usuário" com "Fazer login".
- Secretaria: manter cursos, disciplinas, professores, alunos; gerar currículo do semestre; abrir período; encerrar período (≪include≫ ativar/cancelar disciplinas).
- Aluno: consultar ofertas, matricular-se (obrigatória/optativa), cancelar matrícula, confirmar inscrição (≪include≫ notificar cobranças → Sistema de Cobranças).
- Professor: consultar alunos por disciplina.

**Classes** (atributos = colunas da seção 3; métodos = funções dos módulos JS):
- `Usuario` {abstrata} ← `Aluno`, `Professor`, `Secretaria`
- `Curso` 1 — * `Disciplina`; `Aluno` * — 1 `Curso`
- `Curriculo` 1 — * `Oferta`; `Oferta` * — 1 `Disciplina`; `Oferta` * — 1 `Professor`
- `Aluno` 1 — 0..6 `Matricula` por semestre; `Oferta` 1 — 0..60 `Matricula`
- `NotificacaoCobranca` * — 1 `Aluno`, * — 1 `Curriculo`
- Enumerações: `Papel`, `StatusCurriculo`, `StatusOferta`, `TipoMatricula`, `StatusMatricula`
- Métodos de exemplo: `Matricula.matricular()`, `cancelar()`; `Curriculo.abrirPeriodo()`, `encerrarPeriodo()`; `Oferta.vagasDisponiveis()`, `estaLotada()`; `SistemaCobrancas.notificar(aluno, curriculo)`.

**Pacotes** (iguais às pastas): `paginas` → `gestao` → `dados` → Supabase.

**Componentes**: Navegador → App web (HTML + Bootstrap + JS) → supabase-js → Supabase (Auth + PostgREST + PostgreSQL com RLS/triggers). Sistema de Cobranças representado pela tabela de notificações.

**Estados** (Mermaid no README): Oferta `aberta → ativa | cancelada`; Matrícula `ativa ⇄ cancelada`.

---

## 5. Estrutura de pastas (reaproveitando o Lab 02)

```
lab3/
├─ index.html                 página única (login + telas montadas pelo JS)
├─ css/                       tokens.css, base.css, componentes.css, telas.css
├─ js/
│  ├─ paginas/                construção dinâmica das telas e roteamento
│  │  app.js, rota.js, ui.js, tema.js
│  │  telaLogin.js, telaInicio.js
│  │  telaCursos.js, telaDisciplinas.js, telaUsuarios.js, telaCurriculos.js   (secretaria)
│  │  telaMatricula.js                                                         (aluno)
│  │  telaTurmas.js                                                            (professor)
│  │  telaCobrancas.js                                                         (secretaria)
│  ├─ gestao/                 regras de negócio (uma classe/módulo por classe do diagrama)
│  │  sessao.js, usuarios.js, cursos.js, disciplinas.js,
│  │  curriculos.js, ofertas.js, matriculas.js, cobrancas.js
│  └─ dados/
│     config.js               SUPABASE_URL e anon key (públicas)
│     supabase.js             único lugar que cria o client e trata `error`
├─ supabase/                  schema.sql, policies.sql, functions.sql, seed.sql
├─ docs/
│  ├─ modelos/v1, modelos/v2  .puml + .svg
│  ├─ historias-de-usuario.md (cópia; o oficial fica no README)
│  ├─ testes/checklist-de-testes.md
│  └─ prints/
├─ vendor/                    Bootstrap 5.3.3 + ícones locais
├─ scripts/dev-server.cjs     servidor estático (não abrir por file://)
├─ package.json
└─ README.md                  template do professor
```

O que reaproveitar do Lab 02: `css/` (tokens e tema claro/escuro), `ui.js` (alertas, modais, loading), `rota.js`, `tema.js`, `scripts/dev-server.cjs`, `vendor/`. O que **não** vem: `api.js`/`apiLocal.js` e o JSON Server (substituídos por `dados/supabase.js`).

**Cadastro de usuário pela secretaria sem derrubar a sessão dela:** criar um segundo client em `dados/supabase.js` com `auth: { persistSession: false }` só para o `signUp`, e depois inserir o `perfis` com o client logado. Desligar "Confirm email" no Supabase (Auth → Providers → Email) para as contas de teste funcionarem na hora.

---

## 6. Telas por papel

| Papel | Telas | Ações principais |
| --- | --- | --- |
| Todos | Login | e-mail + senha (Supabase Auth), sair, tema claro/escuro |
| Secretaria | Início (resumo do semestre), Cursos, Disciplinas, Alunos, Professores, Currículos/Ofertas, Cobranças | CRUD; criar currículo, adicionar ofertas, abrir/encerrar período; ver notificações |
| Aluno | Início (status do período), Minha matrícula | lista de ofertas com vagas (`x/60`), badge obrigatória/optativa, contador "3/4 obrigatórias · 1/2 optativas", matricular, cancelar, confirmar inscrição |
| Professor | Minhas turmas | escolher oferta → tabela de alunos (nome, matrícula, tipo) |

Toda ação: botão com estado "carregando", alerta de sucesso só depois do retorno sem `error`, formulário preservado em caso de erro.

---

## 7. Histórias de usuário (vão no README — entrega 1)

| # | História | Critério de aceite |
| --- | --- | --- |
| H1 | Como **usuário**, quero entrar com e-mail e senha para acessar as funções do meu papel. | Senha errada mostra erro; login certo leva à tela do papel; sem perfil, acesso negado. |
| H2 | Como **secretaria**, quero manter cursos (nome e créditos). | CRUD persiste após recarregar; créditos ≤ 0 é recusado. |
| H3 | Como **secretaria**, quero manter disciplinas ligadas a um curso. | Código repetido é recusado; disciplina aparece no curso. |
| H4 | Como **secretaria**, quero cadastrar alunos e professores com senha inicial. | O novo usuário consegue fazer login; a secretaria continua logada. |
| H5 | Como **secretaria**, quero gerar o currículo do semestre com as disciplinas ofertadas e seus professores. | Currículo com semestre único; cada oferta tem disciplina + professor; não repete disciplina no mesmo semestre. |
| H6 | Como **secretaria**, quero abrir o período de matrículas com data de início e fim. | Fora das datas, aluno não consegue matricular nem cancelar. |
| H7 | Como **aluno**, quero ver as disciplinas ofertadas com as vagas restantes. | Mostra `ocupadas/60`; oferta lotada aparece como "Lotada" sem botão. |
| H8 | Como **aluno**, quero me matricular em até 4 obrigatórias e 2 optativas. | A 5ª obrigatória ou 3ª optativa é recusada com mensagem (no JS e no banco). |
| H9 | Como **aluno**, quero cancelar uma matrícula durante o período. | Status vira "cancelada" e a vaga volta; fora do período o botão não aparece. |
| H10 | Como **aluno**, quero confirmar minha inscrição para ser cobrado. | Gera notificação de cobrança com disciplinas e total de créditos. |
| H11 | Como **sistema de cobranças**, quero ser notificado das inscrições para cobrar o aluno. | Notificação aparece na tela "Cobranças" com aluno, semestre e créditos. |
| H12 | Como **secretaria**, quero encerrar o período para definir as disciplinas que vão ocorrer. | Oferta com ≥ 3 alunos fica "Ativa"; com menos fica "Cancelada" e as matrículas dela são canceladas. |
| H13 | Como **professor**, quero ver os alunos matriculados em cada disciplina minha. | Só aparecem as ofertas dele; lista mostra só matrículas ativas. |

---

## 8. Cronograma pelas 4 entregas

### Entrega 1 — Modelo de análise
- [ ] Criar repo GitHub (`Lab3_DIW`) e `README.md` no template do professor.
- [ ] `docs/modelos/v1/casos-de-uso.puml` + `.svg`.
- [ ] Histórias de usuário (seção 7) **dentro do README**.
- [ ] Enviar a URL do repo no Canvas.

### Entrega 2 — Projeto estrutural
- [ ] `docs/modelos/v1/classes.puml` (+ pacotes e componentes, já para adiantar).
- [ ] Estrutura de pastas da seção 5, `index.html` com Bootstrap, navbar por papel, telas vazias.
- [ ] Módulos de `js/gestao/` com as **classes, atributos e stubs dos métodos** do diagrama (corpo `throw new Error("Não implementado")` ou `// TODO`), mesmos nomes do diagrama.
- [ ] Criar o projeto no Supabase e rodar `schema.sql` (só tabelas).

### Entrega 3 — Protótipo
- [ ] `dados/supabase.js` + login/logout com Supabase Auth e leitura do papel.
- [ ] `policies.sql` (RLS) e `functions.sql` (triggers, `vagas_ocupadas`, `encerrar_periodo`).
- [ ] CRUDs da secretaria → currículo/ofertas → abrir período.
- [ ] Fluxo do aluno: ver ofertas → matricular → cancelar → confirmar inscrição.
- [ ] Tela do professor e tela de cobranças.
- [ ] `seed.sql` com dados fictícios: 1 secretaria, 2 professores, ~8 alunos, 1 curso, 8 disciplinas, 1 currículo aberto. Para demonstrar o limite de 60, o seed cria 59 alunos fictícios matriculados numa oferta (gerados em SQL com `generate_series`), assim a 60ª matrícula é feita ao vivo na apresentação.
- [ ] Deploy no GitHub Pages; cadastrar a URL em Supabase → Auth → URL Configuration.

### Entrega 4 — Correção dos diagramas
- [ ] Copiar `v1` para `v2` e aplicar o feedback de aula + o que mudou na implementação.
- [ ] Tabela "o que mudou da v1 para a v2 e por quê" no README.
- [ ] Prints das telas, contas de teste (só fictícias), seção de testes.

---

## 9. Testes (para `docs/testes/checklist-de-testes.md`)

- Login de cada papel; senha errada; usuário sem perfil.
- Aluno tenta 5ª obrigatória / 3ª optativa → recusado (testar também direto via console com supabase-js, para provar que o banco barra).
- Matrícula fora do período → recusada.
- Oferta com 60 → "Lotada"; 61ª matrícula recusada.
- Encerrar período com uma oferta de 2 alunos e outra de 3 → cancelada / ativa.
- Aluno não enxerga matrículas de outro aluno (RLS); professor não vê turma de outro professor.
- Confirmar inscrição gera notificação; cancelar depois gera `atualizacao`.
- Sem internet / Supabase fora → erro claro, sem falso sucesso.
- 375 px e desktop; console sem erros.

**Extra (só se sobrar tempo):** se uma obrigatória for cancelada no encerramento, promover automaticamente uma optativa do aluno para ocupar a vaga (interpretação forte de "alternativas").

---

## 10. Riscos e cuidados

- **RLS ligado sem política = consultas vazias.** Testar cada papel logo depois de criar as políticas.
- **Contagem de vagas com RLS**: aluno não vê matrícula alheia; usar a função `SECURITY DEFINER`.
- **`signUp` troca a sessão** se usar o client principal: usar o client secundário sem persistência.
- **Nunca** colocar a `service_role key` no front; a `anon key` pode ir no `config.js`.
- **Confirmação de e-mail** ligada faz as contas de teste não logarem.
- Projeto Supabase gratuito **pausa após inatividade**: abrir o painel antes da apresentação.
- Dados fictícios (repo público); commits só na conta do Gustavo.

## Pendências para confirmar com o professor

1. Optativa é só "mais uma disciplina" ou substitui obrigatória cancelada?
2. Encerrar o período por botão da secretaria é aceitável (em vez de automático)?
3. Precisa CRUD de cursos ou basta um curso fixo?
