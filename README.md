# 🏷️ SIGMA — Sistema de Matrículas

<table>
  <tr>
    <td width="800px">
      <div align="justify">
        Sistema web de matrículas de uma universidade: a <b>secretaria</b> gera o currículo de cada semestre e mantém cursos, disciplinas, professores e alunos; os <b>alunos</b> se matriculam em até <b>4 disciplinas obrigatórias e 2 optativas</b> dentro do período de matrículas; os <b>professores</b> consultam quem está em cada turma; e o <b>sistema de cobranças</b> é notificado quando o aluno confirma a inscrição. Laboratório 03 de <b>Desenvolvimento de Interfaces Web (DIW)</b> — Engenharia de Software, PUC Minas. Professor: João Paulo Carneiro Aramuni.
      </div>
    </td>
    <td><img src="img/PNG2.png" alt="Logo SIGMA, Sistema de Matrículas PUC Minas" width="240px"/></td>
  </tr>
</table>

---

## 🚧 Status do Projeto

![Versão](https://img.shields.io/badge/Versão-v1.0.0-1f5aa0?style=for-the-badge) ![HTML5](https://img.shields.io/badge/HTML5-1f5aa0?style=for-the-badge&logo=html5&logoColor=white) ![CSS3](https://img.shields.io/badge/CSS3-1f5aa0?style=for-the-badge&logo=css3&logoColor=white) ![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-1f5aa0?style=for-the-badge&logo=javascript&logoColor=white) ![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3.3-1f5aa0?style=for-the-badge&logo=bootstrap&logoColor=white) ![Supabase](https://img.shields.io/badge/Supabase-supabase--js_2.49.4-1f5aa0?style=for-the-badge&logo=supabase&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-RLS_+_triggers-1f5aa0?style=for-the-badge&logo=postgresql&logoColor=white)

Protótipo funcional com as três visões (secretaria, aluno e professor), regras do enunciado validadas no JavaScript e reforçadas no banco, login pelo Supabase Auth, modelos UML no Excalidraw e prints das telas.

---

## 📚 Índice
- [Links Úteis](#-links-úteis)
- [Sobre o Projeto](#-sobre-o-projeto)
- [Histórias de Usuário](#-histórias-de-usuário)
- [Funcionalidades Principais](#-funcionalidades-principais)
- [Tecnologias Utilizadas](#-tecnologias-utilizadas)
- [Arquitetura](#-arquitetura)
- [Instalação e Execução](#-instalação-e-execução)
- [Deploy](#-deploy)
- [Estrutura de Pastas](#-estrutura-de-pastas)
- [Demonstração](#-demonstração)
- [Testes](#-testes)
- [Documentações utilizadas](#-documentações-utilizadas)
- [Autores](#-autores)
- [Contribuição](#-contribuição)
- [Agradecimentos](#-agradecimentos)
- [Licença](#-licença)

---

## 🔗 Links Úteis

- **Enunciado:** DIW · Laboratório 03 — Sistema de Matrículas (Canvas).
- **Modelos UML v1 (Excalidraw):** [`docs/modelos/v1`](docs/modelos/v1) — casos de uso, classes, pacotes, componentes e estados.
- **Prints das telas:** [`docs/prints`](docs/prints) e a seção [Demonstração](#-demonstração).
- **Scripts do banco:** [`supabase/`](supabase) · **Checklist de testes:** [`docs/testes/checklist-de-testes.md`](docs/testes/checklist-de-testes.md).
- **Template de README:** [joaopauloaramuni/desenvolvimento-de-interfaces-web](https://github.com/joaopauloaramuni/desenvolvimento-de-interfaces-web/blob/main/TEMPLATES/template_README.md).

---

## 📝 Sobre o Projeto

A universidade quer informatizar as matrículas. O enunciado define:

- A **secretaria** gera o currículo de cada semestre e mantém disciplinas, professores e alunos.
- Cada **curso** tem nome, número de créditos e várias disciplinas.
- O **aluno** se matricula em **4 disciplinas como 1ª opção (obrigatórias)** e **2 alternativas (optativas)**.
- Só é possível matricular ou cancelar **durante o período de matrículas**.
- No fim do período, a disciplina com **pelo menos 3 alunos** fica ativa; as demais são **canceladas**.
- Cada disciplina tem no máximo **60 alunos**; ao atingir, as matrículas dela fecham.
- Após a inscrição, o **sistema de cobranças é notificado**.
- **Professores** consultam os alunos matriculados em cada disciplina.
- **Todos os usuários têm senha** para entrar.

### Decisões tomadas onde o enunciado não define

| Decisão | Por quê |
| --- | --- |
| O **currículo** é um semestre (`2027/1`) com o período de matrículas; cada disciplina entra nele como uma **oferta** (disciplina + professor + vagas). A matrícula é feita na oferta. | A mesma disciplina pode ser oferecida em vários semestres, com professores diferentes. |
| O aluno pertence a **um curso** e só vê as ofertas das disciplinas desse curso. | O enunciado liga disciplinas a cursos. |
| "Obrigatória" ou "optativa" é escolhida **pelo aluno em cada matrícula** (1ª opção ou alternativa), não é uma propriedade fixa da disciplina: a mesma ES101 pode ser obrigatória para um aluno e optativa para outro. O limite é **4 obrigatórias + 2 optativas por semestre**; o aluno não é obrigado a preencher tudo. | O enunciado fala em "4 disciplinas como 1ª opção" e "2 outras alternativas", ou seja, uma escolha do aluno. |
| Ao **encerrar o período**, se uma obrigatória do aluno for cancelada (menos de 3 alunos), uma optativa dele que vai ocorrer **assume a vaga de obrigatória** (`promovida = true`). | É o papel das "alternativas": substituir a 1ª opção que não vai ocorrer. |
| O período fecha quando a **secretaria clica em "Encerrar período"**. Depois do prazo, é o fluxo normal; antes do prazo, a tela avisa e o fim do período é **antecipado para hoje** (fica registrado em `fim_matricula`). Tudo acontece numa única transação no banco (`encerrar_periodo`). | Sem servidor próprio não há tarefa agendada; a ação manual deixa a regra visível na apresentação, e a transação impede um encerramento pela metade. |
| O **sistema de cobranças** é um ator externo simulado pela tabela `notificacoes_cobranca`, com três tipos: **inscrição** (o aluno confirma), **atualização** (o aluno muda as disciplinas depois de confirmar) e **fechamento** (enviada **automaticamente** para todos os alunos quando o período é encerrado, com o valor final). O banco recalcula disciplinas e créditos em toda notificação. | A cobrança não pode depender só de o aluno lembrar de clicar, nem ficar errada quando uma disciplina é cancelada no encerramento. Não há preço no enunciado: a cobrança é pelos créditos. |
| O número de **créditos do curso** é informativo (total do curso); a cobrança usa os créditos de cada disciplina. | O enunciado pede o atributo, mas não uma regra com ele. |
| A **secretaria cadastra** alunos, professores e outras contas da secretaria com uma senha inicial. A primeira conta da secretaria vem do `04_seed.sql`. | "Todos os usuários têm senhas"; não há autocadastro no enunciado. |
| Excluir um usuário remove o **perfil** (a pessoa perde o acesso), mas a conta continua em *Authentication* do Supabase. | Apagar contas do Auth exige a `service_role key`, que nunca pode ir para o navegador. |
| Disciplina já ofertada não muda de **créditos** nem de **curso**; aluno com matrículas ativas não troca de **curso**. | Mudar depois alteraria cobranças e matrículas já feitas. |

### Limitações conhecidas
- O cadastro de contas usa `signUp` do Supabase Auth, que exige o cadastro público de e-mail ligado. Uma pessoa que se cadastrar sozinha fica **sem perfil** e não vê nada (as políticas de RLS exigem perfil).
- A integração real com um sistema de cobranças (por exemplo um *Database Webhook* do Supabase a cada notificação) não faz parte do protótipo.

---

## 📖 Histórias de Usuário

| # | História | Critério de aceite |
| --- | --- | --- |
| H1 | Como **usuário**, quero entrar com e-mail e senha para acessar as funções do meu papel. | Senha errada mostra erro e não entra; login certo leva ao menu do papel; conta sem perfil é recusada. |
| H2 | Como **secretaria**, quero manter cursos (nome e número de créditos) para organizar as disciplinas de cada curso. | Criar, editar e excluir persistem após recarregar; créditos ≤ 0 é recusado; curso com disciplinas ou alunos não pode ser excluído. |
| H3 | Como **secretaria**, quero manter as disciplinas de cada curso para poder ofertá-las nos currículos. | Código repetido é recusado; disciplina já ofertada não pode ser excluída nem mudar de créditos ou curso. |
| H4 | Como **secretaria**, quero cadastrar alunos, professores e outras contas da secretaria com senha inicial para que todos possam entrar no sistema. | O novo usuário consegue entrar; a secretaria continua logada; e-mail repetido é recusado. |
| H5 | Como **secretaria**, quero gerar o currículo do semestre com as disciplinas ofertadas e seus professores para definir o que os alunos podem escolher. | Semestre no formato `AAAA/1` ou `AAAA/2` e único; a mesma disciplina não entra duas vezes no semestre; o responsável precisa ser professor. |
| H6 | Como **secretaria**, quero abrir o período de matrículas com data de início e fim para que os alunos se matriculem só nesse intervalo. | Só abre com pelo menos uma disciplina e se nenhum outro período estiver aberto; fora das datas o aluno não matricula nem cancela. |
| H7 | Como **aluno**, quero ver as disciplinas ofertadas com as vagas restantes para escolher onde ainda há lugar. | Cada disciplina mostra `ocupadas/60`; com 60 aparece "Lotada", os botões ficam desabilitados e o motivo aparece escrito no cartão. |
| H8 | Como **aluno**, quero me matricular em até 4 obrigatórias (1ª opção) e 2 optativas (alternativas) para montar meu semestre. | A 5ª obrigatória ou a 3ª optativa é recusada com mensagem, pela interface e pelo banco (mesmo com requisições em paralelo). |
| H9 | Como **aluno**, quero cancelar uma matrícula durante o período para mudar de ideia sem perder a vaga dos colegas. | A vaga volta; fora do período o botão não aparece e o banco recusa. |
| H10 | Como **aluno**, quero confirmar minha inscrição (e atualizá-la se mudar algo) para ser cobrado pelas disciplinas certas do semestre. | Gera uma notificação de "inscrição" com as disciplinas e o total de créditos; mudanças depois pedem "Atualizar cobrança", que gera uma "atualização". |
| H11 | Como **secretaria**, quero consultar as notificações enviadas ao sistema de cobranças para conferir o que cada aluno vai pagar. | A tela "Cobranças" lista data, aluno, semestre, tipo (inscrição, atualização, fechamento), disciplinas e créditos, com filtro por semestre. |
| H12 | Como **secretaria**, quero encerrar o período para definir as disciplinas que vão ocorrer no semestre seguinte. | Oferta com ≥ 3 alunos fica "Ativa"; com menos fica "Cancelada" e guarda quantos estavam inscritos; as matrículas dela são canceladas; tudo numa transação; antes do prazo, a tela avisa que o fim será antecipado. |
| H13 | Como **aluno**, quero que uma optativa assuma o lugar de uma obrigatória cancelada para não ficar com o semestre incompleto. | No encerramento, para cada obrigatória perdida uma optativa ativa do aluno vira obrigatória e aparece "Assumiu a vaga de obrigatória" no histórico. |
| H14 | Como **sistema de matrículas**, quero enviar ao sistema de cobranças o fechamento de cada aluno ao encerrar o período para que ninguém seja cobrado por disciplina cancelada. | Cada aluno com matrícula no semestre recebe uma notificação "fechamento" com o valor final calculado pelo banco. |
| H15 | Como **professor**, quero ver os alunos matriculados em cada disciplina minha para conhecer minhas turmas. | Só aparecem as ofertas do professor e só as matrículas ativas, com nome, matrícula, e-mail e tipo. |
| H16 | Como **aluno**, quero consultar meu histórico para saber quais disciplinas vão ocorrer e quanto foi cobrado. | Cada semestre mostra as matrículas com o resultado ("Vai ocorrer", "Disciplina cancelada", "Cancelada por você") e as cobranças enviadas. |

---

## ✨ Funcionalidades Principais

**Secretaria**
- Painel do semestre: período, matrículas ativas, turmas lotadas e turmas abaixo do mínimo.
- Currículos: gerar semestre, adicionar disciplinas com professor e vagas, abrir período, editar datas, **encerrar período** com prévia do resultado (e aviso quando antecipa o prazo), ver alunos de cada turma.
- CRUD de cursos, disciplinas (busca e filtro por curso) e usuários (alunos, professores, secretaria).
- Notificações enviadas ao sistema de cobranças (inscrição, atualização e fechamento), com filtro por semestre.

**Aluno**
- Contadores de obrigatórias (x/4), optativas (x/2) e créditos.
- Disciplinas do curso com barra de ocupação (marca do mínimo de 3 e limite de 60) e o motivo escrito quando não dá para se matricular.
- Matricular como obrigatória ou optativa, cancelar, confirmar inscrição / atualizar cobrança.
- Histórico por semestre, com a optativa que assumiu a vaga de obrigatória e o fechamento da cobrança.

**Professor**
- Turmas por semestre, ocupação e lista de alunos matriculados.

**Geral**
- Login pelo Supabase Auth; telas e menu montados conforme o papel.
- Identidade visual SIGMA: logo própria, tema claro (padrão: papel claro com toques de ciano, lilás-rosado e verde-menta) e tema escuro (grafite neutro com destaques em lilás claro), escolhidos pelo botão na barra; layout responsivo; retorno visual em toda ação (carregando, sucesso, erro sem perder o que foi digitado).
- **Modo demonstração**: sem as chaves do Supabase, o mesmo sistema roda com os dados no `localStorage`, para apresentar sem internet.

---

## 🛠 Tecnologias Utilizadas

### 💻 Front-end
- **HTML5, CSS3 e JavaScript** (módulos ES, sem etapa de build).
- **Bootstrap 5.3.3** (CSS e `bootstrap.bundle.min.js`, cópia local em `vendor/`): navbar com *collapse*, grid, `card`, `badge`, `alert`, `modal`, `toast`, `table`, `nav-tabs`, `input-group`, `form-control`/`form-select` com validação (`was-validated`, `invalid-feedback`). **Bootstrap Icons 1.11.3**.
- Fonte **Barlow** (local) e design system próprio aplicado por cima do Bootstrap com variáveis CSS (`css/tokens.css`): tinta em azul da marca, ação em ciano, destaques em lilás-rosado, sucesso em verde-menta. Tema escuro com os mesmos tokens (`[data-bs-theme="dark"]` do Bootstrap), em grafite neutro. Logos em `img/PNG1.png` (barra) e `img/PNG2.png` (login), com versões claras `-escuro.png` para o tema escuro.

### 🖥️ Back-end (BaaS)
- **Supabase**: PostgreSQL, PostgREST (API REST automática) e **Supabase Auth** (e-mail e senha).
- **supabase-js 2.49.4** (`vendor/supabase/supabase.js`, versão UMD).
- **Row Level Security**, funções e *triggers* em PL/pgSQL (`supabase/`).

### ⚙️ Infraestrutura e ferramentas
- **Node.js ≥ 18** só para o servidor local (`scripts/dev-server.cjs`), os testes e a geração de imagens.
- **PGlite 0.6.1** (PostgreSQL em WebAssembly) para testar os scripts SQL sem conta no Supabase.
- **Excalidraw** (`@excalidraw/utils` 0.1.9) para os diagramas UML, gerados por `scripts/gerar-diagramas.mjs`.
- **puppeteer-core** com o Edge/Chrome já instalado para renderizar os diagramas e tirar as prints (`scripts/gerar-prints.mjs`).

---

## 🏗 Arquitetura

Três camadas, que são exatamente os pacotes do diagrama de pacotes e as pastas do código:

```
js/paginas  →  js/gestao  →  js/dados  →  Supabase (Auth + PostgREST + PostgreSQL)
(telas)        (regras)      (acesso)       ou localStorage no modo demonstração
```

- **`js/paginas`** monta cada tela com Bootstrap conforme o hash da URL e o papel do usuário (`app.js`). Só importa `js/gestao`.
- **`js/gestao`** tem uma classe por classe do diagrama (`Curso`, `Disciplina`, `Curriculo`, `Oferta`, `Matricula`, `NotificacaoCobranca`, `Aluno`, `Professor`, `Secretaria`, `SistemaCobrancas`) e o módulo `sessao`. Atributos com os mesmos nomes das colunas; regras do enunciado nos métodos.
- **`js/dados/banco.js`** é o único ponto de acesso a dados: `auth`, `tabela(nome).listar/buscar/inserir/atualizar/remover` e `rpc(nome, args)`. Usa `supabaseBanco.js` (supabase-js) ou `bancoLocal.js` (modo demonstração, que repete as mesmas funções do banco).

### Regras em duas camadas

| Regra | No JavaScript (`js/gestao`) | No banco (`supabase/02_funcoes.sql`) |
| --- | --- | --- |
| Máximo de 60 por disciplina | `Oferta.estaLotada()`, `Matricula.matricular()` | trigger `validar_matricula` com `SELECT … FOR UPDATE` na oferta (duas pessoas não pegam a 60ª vaga juntas) |
| 4 obrigatórias + 2 optativas | `Matricula.LIMITES` | mesmo trigger, travando também o aluno (requisições em paralelo não passam do limite) |
| Só dentro do período | `Curriculo.periodoAberto()` | mesmo trigger, com a data de Brasília (`hoje()`), não a do servidor em UTC |
| Disciplina do curso do aluno | `Matricula.matricular()` | mesmo trigger |
| Mínimo de 3 alunos, promoção da optativa e fechamento da cobrança | `Curriculo.encerrarPeriodo()` chama a função do banco | função `encerrar_periodo` (uma transação; só a secretaria executa) |
| Situação da disciplina só muda no encerramento; responsável é professor | `Oferta.salvar()` | trigger `validar_oferta` |
| Valor e tipo da cobrança | `SistemaCobrancas.notificar()` | trigger `preencher_notificacao` recalcula disciplinas e créditos e valida inscrição/atualização/fechamento |
| Quem vê o quê | menus por papel | **RLS** em todas as tabelas (`03_politicas.sql`) |

O aluno não enxerga as matrículas dos colegas (RLS), então a ocupação das turmas vem da função `vagas_ocupadas()` (`SECURITY DEFINER`), que devolve só as contagens.

### Modelos UML (feitos no Excalidraw)

Versão atual: **v2**, corrigida depois da revisão. A v1 continua guardada em [`docs/modelos/v1`](docs/modelos/v1). Os arquivos editáveis (`.excalidraw`), as imagens em SVG e PNG e a explicação de cada diagrama estão em [`docs/modelos/v2`](docs/modelos/v2). Clique na imagem para ver em tamanho real.

#### Casos de uso
[![Diagrama de casos de uso](docs/modelos/v2/casos-de-uso.png)](docs/modelos/v2/casos-de-uso.svg)

#### Classes
Atributos com os mesmos nomes das colunas do Supabase (as chaves estrangeiras aparecem como associações); métodos com os mesmos nomes dos métodos em `js/gestao`.

[![Diagrama de classes](docs/modelos/v2/classes.png)](docs/modelos/v2/classes.svg)

#### Pacotes (visão lógica)
[![Diagrama de pacotes](docs/modelos/v2/pacotes.png)](docs/modelos/v2/pacotes.svg)

#### Componentes
[![Diagrama de componentes](docs/modelos/v2/componentes.png)](docs/modelos/v2/componentes.svg)

#### Estados
[![Diagrama de estados](docs/modelos/v2/estados.png)](docs/modelos/v2/estados.svg)

### O que mudou da v1 para a v2 e por quê

| Diagrama | Mudança | Por quê |
| --- | --- | --- |
| Casos de uso | Tirado o «extend» de "Ofertar disciplina"; a secretaria se liga direto a ele. | Ofertar não é opcional (sem oferta o período não abre) e é uma ação própria na tela. |
| Casos de uso | Novos: "Editar datas do período", "Manter contas da secretaria", secretaria em "Consultar alunos matriculados", "Confirmar inscrição ou atualizar cobrança". | Eram ações visíveis na interface sem caso de uso. |
| Casos de uso | "Encerrar período" passa a incluir "Notificar sistema de cobranças" e "Promover optativa no lugar da obrigatória cancelada". "Sair" foi removido. | O encerramento agora envia o fechamento da cobrança e aplica as alternativas; "Sair" não é um objetivo do usuário. |
| Classes | Curso–Disciplina deixou de ser composição (agora 1 — 0..*). | O código impede excluir curso com disciplinas e permite curso sem disciplinas. |
| Classes | `matricula` e `curso_id` desceram para Aluno; `criado_em` entrou em Usuario; chaves estrangeiras saíram dos atributos (ficam nas associações). | Só o aluno usa esses campos; o diagrama mostrava a mesma informação duas vezes. |
| Classes | Estáticos sobrescritos (`listar`, `buscar`), `MENSAGEM_DUPLICADO`, `PAPEL`, `descricaoPapel`, `salvar()` das subclasses, `prazoTerminou()`, `inscritos()`, `ocupadas_final`, `promovida`, tipo `fechamento`. | Alinhar com o código atual de `js/gestao`. |
| Classes | Tipos `AlunoMatriculado`, `Resultado`, `ItemCobranca`, `SituacaoInscricao` («datatype»). | Os métodos retornavam tipos que não existiam no diagrama. |
| Classes | "0..6 por semestre" virou `0..*` com restrição OCL (≤ 4 obrigatórias e ≤ 2 optativas por currículo). | Limite por semestre é restrição, não multiplicidade. |
| Classes | Módulo `sessao` (login) com nota "senha em auth.users"; dependência Aluno → SistemaCobrancas. | O requisito "todos têm senha" não aparecia; Aluno chama `notificar()`. |
| Pacotes | Nota corrigida: `js/paginas` só importa `js/gestao` (o modo demonstração chega pela `sessao.js`). | Na v1 a nota dizia isso, mas `app.js` importava `js/dados`; o código foi corrigido. |
| Geral | O projeto passou a se chamar **SIGMA**, com logo própria, e o visual foi refeito: tema claro em tons suaves e tema escuro em grafite neutro (`tema.js`). | Identidade definida pelo grupo; o visual anterior, herdado do Lab 02, era escuro demais. |
| Pacotes | Pacote "supabase (scripts SQL)" separado do serviço em execução; `index.html` carrega CSS **e JS** de `vendor`. | Os scripts são código; o serviço aparece no diagrama de componentes. |
| Componentes | Sem notação de implantação («device», «cloud»); interfaces fornecidas e requeridas (Regras, IBanco, cliente Supabase, Auth API, REST API, SQL, Web Storage); `supabaseBanco.js` e `bancoLocal.js` aparecem. | Diagrama de componentes mostra componentes e interfaces. |
| Componentes | Sistema de Cobranças recebe pela tabela `notificacoes_cobranca` (INSERT), com nota sobre o Database Webhook em produção. | Na v1 ele "lia" o banco direto, o que a RLS impede. |
| Estados | Guardas em `encerrarPeriodo()` (prazo terminou ou antecipação), `excluir()` e "retirar do currículo [sem matrículas]" levando ao estado final, `ocupadas_final`, autotransição de promoção da optativa, estados finais da matrícula. | Faltavam transições que o código executa. |

### Tabelas

| Tabela | Colunas |
| --- | --- |
| `perfis` | `id` (= `auth.users.id`), `nome`, `email`, `papel`, `matricula`, `curso_id`, `criado_em` |
| `cursos` | `id`, `nome`, `creditos` |
| `disciplinas` | `id`, `codigo`, `nome`, `creditos`, `curso_id` |
| `curriculos` | `id`, `semestre`, `inicio_matricula`, `fim_matricula`, `status` |
| `ofertas` | `id`, `curriculo_id`, `disciplina_id`, `professor_id`, `vagas`, `status`, `ocupadas_final` |
| `matriculas` | `id`, `aluno_id`, `oferta_id`, `tipo`, `status`, `promovida`, `criada_em` |
| `notificacoes_cobranca` | `id`, `aluno_id`, `curriculo_id`, `tipo` (`inscricao`, `atualizacao`, `fechamento`), `total_creditos`, `disciplinas`, `criada_em` |
---

## 🔧 Instalação e Execução

### Pré-requisitos
- **Node.js 18 ou mais novo** (só para o servidor local e os testes).
- Uma conta gratuita no **Supabase** (opcional: sem ela o sistema roda em modo demonstração).

### Rodar

```bash
npm install          # só é preciso para os testes e scripts; o site usa as cópias em vendor/
npm start            # http://localhost:5530
```

O `js/dados/config.js` já aponta para o projeto Supabase do SIGMA. Para usar o modo demonstração (dados no navegador, sem internet), abra `http://localhost:5530/?demo` ou deixe os dois campos de `config.js` vazios.

No Windows também dá para dar dois cliques em `abrir.bat` (e `fechar.bat` para parar). **Não abra o `index.html` direto pelo explorador de arquivos**: os módulos JavaScript não funcionam em `file://`.

### Ligar a outro projeto Supabase

1. Crie um projeto em [supabase.com](https://supabase.com).
2. Em **SQL Editor**, rode na ordem: `supabase/01_tabelas.sql`, `02_funcoes.sql`, `03_politicas.sql`, `04_seed.sql`.
3. Em **Authentication → Sign In / Providers → Email**, desligue **Confirm email** (as contas de teste entram na hora).
4. Em **Settings → API**, copie a **Project URL** e a chave **publishable** (antiga *anon public*) para `js/dados/config.js`:
   ```js
   export const SUPABASE_URL = "https://SEU-PROJETO.supabase.co";
   export const SUPABASE_ANON_KEY = "sb_publishable_...";
   ```
   A chave *publishable* é pública por natureza; quem protege os dados é a RLS. **Nunca** use a chave *secret* (antiga `service_role`) no front-end.
5. `npm start` e entre com uma conta da seção [Demonstração](#-demonstração).

Para forçar o modo demonstração mesmo com as chaves preenchidas, abra `http://localhost:5530/?demo`.

---

## 🚀 Deploy

O site é estático e fica no **GitHub Pages** (Settings → Pages → *Deploy from a branch* → `main`, pasta `/ (root)`): https://gustavoalkimim.github.io/Lab3_DIW/ . Ele usa o Supabase configurado em `config.js`; a URL publicada precisa estar em **Authentication → URL Configuration** do Supabase. Para apresentar sem internet, use `?demo` no endereço.

---

## 📂 Estrutura de Pastas

```
.
├── index.html                 # página única; as telas são montadas pelo JS
├── img/                       # logos PNG1 (barra), PNG2 (login), versões -escuro e favicon
├── css/
│   ├── tokens.css             # cores, espaços e tipografia (claro e escuro)
│   ├── base.css               # ajustes globais sobre o Bootstrap
│   ├── componentes.css        # barra, painéis, selos, tabelas, modais, toasts
│   └── telas.css              # estilos das telas do sistema de matrículas
├── js/
│   ├── paginas/               # construção dinâmica das páginas (uma tela por arquivo)
│   ├── gestao/                # classes do diagrama e regras de negócio
│   └── dados/                 # banco.js (interface), supabaseBanco.js, bancoLocal.js, seedDemo.js, config.js
├── supabase/                  # 01_tabelas, 02_funcoes, 03_politicas, 04_seed (.sql)
├── docs/
│   ├── modelos/v1/            # diagramas UML, 1ª versão (Excalidraw: .excalidraw + .png + .svg)
│   ├── modelos/v2/            # diagramas UML corrigidos (versão atual)
│   ├── testes/                # checklist de testes
│   └── prints/                # capturas de tela usadas no README
├── scripts/
│   ├── dev-server.cjs         # servidor local com recarga automática (porta 5530)
│   ├── copiar-vendor.cjs      # copia Bootstrap e supabase-js de node_modules para vendor/
│   ├── testar-sql.mjs         # testes do banco no PGlite (npm run test:sql)
│   ├── gerar-diagramas.mjs    # desenha os diagramas com o Excalidraw (npm run diagramas -- v2)
│   ├── gerar-prints.mjs       # tira as prints das telas (npm run prints)
│   └── diagramas/v1, v2/      # descrição de cada diagrama (casos-de-uso.js, classes.js, …)
├── vendor/                    # Bootstrap, Bootstrap Icons, supabase-js e fontes (funciona offline)
├── abrir.bat / fechar.bat     # atalhos para Windows
└── package.json
```

---

## 🎥 Demonstração

Contas fictícias (as mesmas no Supabase, via `04_seed.sql`, e no modo demonstração). **Senha de todas: `senha123`**.

| Papel | E-mail | O que mostrar |
| --- | --- | --- |
| Secretaria | `secretaria@example.com` | Currículos → encerrar 2027/1 (antecipando o prazo); cadastrar aluno; Cobranças (inscrição e fechamento) |
| Aluno | `diego@example.com` | Matrícula: pegar a 60ª vaga de ES101, ES102 obrigatória, ES106 e ES103 optativas, confirmar inscrição. Depois do encerramento: ES104 cancelada e ES103 assume a vaga de obrigatória |
| Aluna | `elisa@example.com` | Depois que o Diego pega a 60ª vaga, ES101 aparece lotada para ela |
| Professora | `ana.ribeiro@example.com` | Minhas turmas → ES101 com 60 alunos |
| Professores | `bruno.lima@example.com`, `carla.souza@example.com` | Outras turmas |
| Alunos | `fabio@`, `gabriela@`, `hugo@`, `iara@example.com` e `ficticio01..59@example.com` | Iara é de outro curso (Ciência da Computação) |

Base de demonstração: semestre **2026/2 encerrado** (histórico com uma disciplina ativa, uma cancelada e as cobranças de fechamento) e **2027/1 com matrículas abertas** (de 7 dias atrás até daqui a 14 dias), em que ES101 tem 59 alunos, ES102 tem 3, ES103 tem 2 e as demais quase vazias. No modo demonstração, o botão **Restaurar dados** na faixa amarela volta a essa base.

### Telas

Prints geradas automaticamente no modo demonstração (`npm run prints`), repetindo o fluxo principal: Diego monta o semestre e confirma a inscrição, a secretaria encerra o período e o sistema envia o fechamento das cobranças.

| Login | Secretaria · início |
| --- | --- |
| ![Tela de login](docs/prints/01-login.png) | ![Painel da secretaria](docs/prints/02-secretaria-inicio.png) |

| Secretaria · currículo do semestre | Secretaria · prévia do encerramento |
| --- | --- |
| ![Currículo 2027/1 com ocupação das turmas](docs/prints/03-secretaria-curriculo.png) | ![Prévia: quem fica (≥ 3 alunos) e quem é cancelado](docs/prints/13-secretaria-encerrar-previa.png) |

| Secretaria · período encerrado (inscritos guardados) | Secretaria · cobranças (inscrição, atualização, fechamento) |
| --- | --- |
| ![Disciplinas ativas e canceladas](docs/prints/14-secretaria-periodo-encerrado.png) | ![Notificações enviadas ao sistema de cobranças](docs/prints/12-secretaria-cobrancas.png) |

| Secretaria · disciplinas | Secretaria · cursos |
| --- | --- |
| ![CRUD de disciplinas](docs/prints/04-secretaria-disciplinas.png) | ![CRUD de cursos](docs/prints/05-secretaria-cursos.png) |

| Secretaria · novo aluno | Aluno · matrícula (60ª vaga, 3/4 + 2/2) |
| --- | --- |
| ![Cadastro de aluno com senha inicial](docs/prints/06-secretaria-novo-aluno.png) | ![Tela de matrícula do aluno](docs/prints/07-aluno-matricula.png) |

| Aluno · confirmar inscrição | Aluno · histórico (antes do encerramento) |
| --- | --- |
| ![Confirmação que notifica o sistema de cobranças](docs/prints/08-aluno-confirmar-inscricao.png) | ![Histórico por semestre](docs/prints/09-aluno-historico.png) |

| Aluna · turma lotada (60/60), com o motivo escrito | Professor · alunos da turma |
| --- | --- |
| ![Turma lotada com botões desabilitados e o motivo](docs/prints/10-aluno-turma-lotada.png) | ![Lista de alunos matriculados](docs/prints/11-professor-turmas.png) |

| Aluno · histórico depois do encerramento |
| --- |
| ![Optativa que assumiu a vaga da obrigatória cancelada e cobrança de fechamento](docs/prints/18-aluno-historico-encerrado.png) |

| Celular · matrícula | Celular · menu |
| --- | --- |
| ![Matrícula no celular](docs/prints/15-celular-matricula.png) | ![Menu no celular](docs/prints/16-celular-menu.png) |

| Tema escuro · login | Tema escuro · matrícula |
| --- | --- |
| ![Login no tema escuro](docs/prints/17-tema-escuro-login.png) | ![Matrícula no tema escuro](docs/prints/19-tema-escuro-matricula.png) |

---

## 🧪 Testes

- **Banco (automático):** `npm run test:sql` roda os quatro scripts do Supabase num PostgreSQL embutido e confere 42 itens: seed repetível, senha bcrypt, 60ª vaga aceita e 61ª recusada, limite 4 + 2, período, disciplina de outro curso, RLS de cada papel (inclusive conta sem perfil), regras das notificações, status da oferta só no encerramento, responsável precisa ser professor, e o encerramento completo (ativas/canceladas, `ocupadas_final`, promoção da optativa, fechamento com o valor certo, fim antecipado, não encerra duas vezes).
- **Interface (automático):** `npm run prints` entra com cada papel no modo demonstração, repete o fluxo (60ª vaga, limite 4 + 2, confirmar inscrição, turma lotada, encerrar período, histórico com a promoção) e falha se aparecer qualquer erro no console do navegador.
- **Interface (manual):** roteiro em [`docs/testes/checklist-de-testes.md`](docs/testes/checklist-de-testes.md).

---

## 🔗 Documentações utilizadas

- [Bootstrap 5.3](https://getbootstrap.com/docs/5.3/) · [Bootstrap Icons](https://icons.getbootstrap.com/)
- [Supabase](https://supabase.com/docs) · [supabase-js](https://supabase.com/docs/reference/javascript) · [Supabase Auth](https://supabase.com/docs/guides/auth) · [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [PostgreSQL — Triggers e PL/pgSQL](https://www.postgresql.org/docs/current/plpgsql-trigger.html)
- [PGlite](https://pglite.dev/)
- [Excalidraw](https://excalidraw.com/) · [@excalidraw/utils](https://www.npmjs.com/package/@excalidraw/utils) · [Puppeteer](https://pptr.dev/)
- [Diagrama de pacotes — Engenharia de Software Moderna, cap. 4](https://engsoftmoderna.info/cap4.html)
- [Projetos de exemplo da disciplina](https://github.com/joaopauloaramuni/desenvolvimento-de-interfaces-web)

---

## 👥 Autores

| Nome | GitHub |
| --- | --- |
| Gustavo Alkimim | [@gustavoalkimim](https://github.com/gustavoalkimim) |

---

## 🤝 Contribuição

Projeto acadêmico individual. Sugestões são bem-vindas por *issue* ou *pull request*:

1. Faça um *fork* do repositório.
2. Crie uma *branch*: `git checkout -b minha-melhoria`.
3. Faça o *commit* das alterações e envie a *branch*.
4. Abra um *pull request* descrevendo a mudança.

---

## 🙏 Agradecimentos

- Ao professor **João Paulo Carneiro Aramuni**, pelo enunciado, pelo template de README e pelo feedback em aula.
- À **PUC Minas** e ao curso de Engenharia de Software.
- Às comunidades do Bootstrap, do Supabase e do PostgreSQL.

---

## 📄 Licença

Projeto acadêmico desenvolvido para a disciplina de Desenvolvimento de Interfaces Web (PUC Minas), sem licença de uso definida. Bootstrap, Bootstrap Icons e supabase-js seguem a licença MIT (`vendor/*/LICENSE`); as fontes Barlow, a licença SIL OFL (`vendor/fonts/OFL-Barlow.txt`). Todos os dados de demonstração são fictícios.
