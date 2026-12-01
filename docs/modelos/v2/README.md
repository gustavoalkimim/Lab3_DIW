# Modelos UML · versão 2 (atual)

Versão corrigida dos modelos, depois de uma revisão crítica do projeto (no papel do professor) e das mudanças que ela trouxe para o código: encerramento do período numa transação no banco, promoção da optativa, cobrança de fechamento e o login modelado. A tabela "o que mudou da v1 para a v2 e por quê" está no [README principal](../../README.md#o-que-mudou-da-v1-para-a-v2-e-por-quê). A versão anterior continua em [`../v1`](../v1).

Se o professor pedir mais correções em aula, elas entram numa `v3`, sem apagar esta pasta.

Todos os diagramas foram feitos no **Excalidraw**. Cada um tem três arquivos:

| Arquivo | Para quê |
| --- | --- |
| `*.excalidraw` | Fonte editável: abra em [excalidraw.com](https://excalidraw.com) (menu → Abrir) ou na extensão Excalidraw do VS Code |
| `*.png` | Imagem usada no README (2× de resolução) |
| `*.svg` | Imagem vetorial (zoom sem perder qualidade, fontes embutidas) |

| Diagrama | O que mostra |
| --- | --- |
| `casos-de-uso` | Atores (Secretaria, Aluno, Professor, Sistema de Cobranças, generalizados em Usuário), casos de uso e «include» |
| `classes` | Classes de `js/gestao` e o módulo `sessao`, com atributos = colunas do Supabase, métodos, multiplicidades, restrições OCL, enumerações e tipos de dados |
| `pacotes` | Visão lógica: as pastas `js/paginas → js/gestao → js/dados`, `vendor` e os scripts SQL |
| `componentes` | Componentes e interfaces: telas, regras, `banco.js` e suas duas implementações, supabase-js, Supabase Auth, PostgREST, PostgreSQL e o sistema de cobranças |
| `estados` | Ciclo de vida do currículo, da disciplina ofertada e da matrícula, com guardas e ações |

## Como regerar

As descrições estão em `scripts/diagramas/v2/*.js` e o desenho é feito pela própria biblioteca do Excalidraw (`@excalidraw/utils`) num navegador sem janela:

```bash
npm install
npm run diagramas -- v2
```
