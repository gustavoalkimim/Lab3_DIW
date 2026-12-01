# Modelos UML · versão 1

Primeira versão dos modelos, feita antes da revisão. **Não apague esta pasta**: a avaliação considera a evolução dos modelos. As correções estão em [`../v2`](../v2), e o README principal tem a tabela "o que mudou da v1 para a v2 e por quê".

Todos os diagramas foram feitos no **Excalidraw**. Cada um tem três arquivos:

| Arquivo | Para quê |
| --- | --- |
| `*.excalidraw` | Fonte editável: abra em [excalidraw.com](https://excalidraw.com) (menu → Abrir) ou na extensão Excalidraw do VS Code |
| `*.png` | Imagem usada no README (2× de resolução) |
| `*.svg` | Imagem vetorial (zoom sem perder qualidade, fontes embutidas) |

| Diagrama | O que mostra |
| --- | --- |
| `casos-de-uso` | Atores (Secretaria, Aluno, Professor, Sistema de Cobranças, generalizados em Usuário), casos de uso, «include» e «extend» |
| `classes` | Classes de `js/gestao` com atributos = colunas do Supabase, métodos, multiplicidades e enumerações |
| `pacotes` | Visão lógica: as pastas `js/paginas → js/gestao → js/dados` e suas dependências |
| `componentes` | Navegador, supabase-js, Supabase Auth, PostgREST, PostgreSQL e o sistema de cobranças |
| `estados` | Ciclo de vida do currículo, da disciplina ofertada e da matrícula |

## Como regerar

As descrições dos diagramas estão em `scripts/diagramas/v1/*.js` e o desenho é feito pela própria biblioteca do Excalidraw (`@excalidraw/utils`) num navegador sem janela:

```bash
npm install
npm run diagramas -- v1
```
