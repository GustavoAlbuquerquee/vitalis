# Vitalis: front-end

Interface do Vitalis em **React 19 + TypeScript + Vite**, estilizada com **CSS puro** (CSS Modules).

> **Integrado à API REST.** Todas as telas leem os dados de `/api/v1` e toda ação grava pela API. Não há dados de exemplo no front-end: o que aparece na tela é o que está no banco H2 da API. Erros da API (`codigo`, `mensagem`, `detalhes`) aparecem no próprio formulário, no padrão de alerta do design system.

## Rodando

O front-end precisa da API em execução. Na raiz do repositório:

```bash
# API (porta 8080). O banco fica em ./data/vitalis e é criado na primeira execução.
mvn spring-boot:run
```

Em outro terminal:

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # checagem de tipos
npm run build      # checagem de tipos + build de produção em dist/
npm run build:artefato   # build com rotas por # e caminhos relativos
```

Requer Node 20 ou superior.

### Endereço da API

| Variável | Onde | Padrão | Uso |
|---|---|---|---|
| `VITALIS_API` | ambiente do `npm run dev` | `http://localhost:8080` | Destino do proxy do Vite para `/api` |
| `VITE_API_URL` | build (`.env` ou ambiente) | `/api/v1` | Prefixo usado pelo cliente em `src/api/http.ts` |

Em desenvolvimento o Vite repassa `/api` para a API, então não há CORS a configurar. Para apontar para outra porta: `VITALIS_API=http://localhost:8081 npm run dev`.

## Telas

| Rota | Tela | Rotas da API usadas |
|---|---|---|
| `/` | Painel do dia: consultas, internações, ocupação, altas previstas, painel de chamada | `GET /consultas`, `/internacoes?status=ATIVA`, `/quartos`, `/profissionais`, `/pacientes` |
| `/consultas` | Agenda do dia (grade profissionais × horários ou lista), com o próximo passo de cada consulta | `GET /consultas?data=`, `PATCH /consultas/{id}/confirmacao`, `/inicio`, `/conclusao` |
| `/consultas/nova` | Agendar consulta ou registrar emergência, sugerindo só os profissionais livres no horário | `GET /profissionais/disponiveis`, `GET /consultas`, `POST /consultas` |
| `/consultas/:id` | Consulta: confirmar presença, iniciar, concluir, registrar falta, cancelar, observações. Só aparecem as transições válidas para a situação atual | `GET /consultas/{id}`, `PATCH /consultas/{id}/confirmacao`, `/inicio`, `/conclusao`, `/nao-comparecimento`, `/observacoes`, `DELETE /consultas/{id}` |
| `/internacoes` | Internações por status | `GET /internacoes`, `GET /quartos` |
| `/internacoes/nova` | Nova internação, com escolha visual do quarto (RN4, RN5) | `POST /internacoes` |
| `/internacoes/:id` | Internação: alta, transferência e cancelamento | `PATCH /internacoes/{id}/alta`, `/transferencia`, `/cancelamento` |
| `/procedimentos` | Cirurgias: agendar, iniciar, concluir e cancelar procedimentos | `GET/POST /procedimentos-cirurgicos`, `PATCH .../inicio`, `/conclusao`, `/cancelamento` |
| `/quartos` | Mapa de ocupação por andar e cadastro de quarto, com a regra de capacidade por tipo | `GET /quartos`, `POST /quartos` |
| `/quartos/:id` | Quarto: vagas, ocupantes, histórico; editar, desativar, manutenção, interdição e liberação | `GET/PUT/DELETE /quartos/{id}`, `PATCH /quartos/{id}/situacao` |
| `/pacientes` | Lista com busca por nome ou CPF | `GET /pacientes?nome=&cpf=` |
| `/pacientes/:id` | Ficha do paciente e histórico médico (RF6, RN6) | `GET /pacientes/{id}`, `/pacientes/{id}/historico` |
| `/pacientes/novo` · `/:id/editar` | Cadastro, edição, desativação e reativação | `POST/PUT/DELETE /pacientes`, `PATCH /pacientes/{id}/reativacao` |
| `/profissionais` | Profissionais em grade ou tabela | `GET /profissionais` |
| `/profissionais/:id` | Agenda do dia, disponibilidade semanal, encaminhamentos (clínico geral), procedimentos (cirurgião), desativação e reativação | `POST /profissionais/{id}/disponibilidades`, `/encaminhamentos`, `DELETE` e `PUT /profissionais/{id}` |
| `/profissionais/novo` · `/:id/editar` | Cadastro com disponibilidade inicial, e edição | `POST/PUT /profissionais` |
| `/atendimentos` | Atendimentos com filtros combinados, quartos disponíveis e fila de emergência | `GET /atendimentos`, `/quartos/disponiveis`, `/consultas/emergencias` |
| `/indicadores` | Indicadores gerenciais por período | `GET /indicadores` |
| `/design-system` | Design system vivo | |

### Regras que a tela mostra antes de enviar

A tela avisa, mas quem decide é a API: o envio acontece e a resposta de erro aparece no formulário.

- Quarto: faixa de leitos por tipo (Enfermaria de 2 a 6, Apartamento 1 ou 2, UTI 1, Isolamento 1). Fora da faixa a API responde `422` `TIPO_QUARTO_INCOMPATIVEL`.
- Consulta: só os profissionais livres no horário aparecem como sugestão (`GET /profissionais/disponiveis`); conflito de agenda do paciente ou do profissional volta como `409`.
- Emergência duplicada para o mesmo paciente volta como `409`.
- Encaminhamento para paciente inexistente volta como `404`.

## Estrutura

A organização espelha a do back-end: um diretório por módulo de domínio.

```
src/
├── app/            # layout, rotas, tema
├── ds/             # design system: componentes genéricos, sem domínio
├── componentes/    # componentes de domínio usados por mais de um módulo (inclui ErroApi)
├── modulos/        # uma pasta por tela ou módulo: painel, pacientes, profissionais,
│                   # consultas, internacoes, procedimentos, quartos, atendimentos,
│                   # indicadores, design-system
├── api/            # cliente HTTP (http.ts), funções por endpoint (vitalis.ts), hooks de carga e ação
├── dominio/        # regras que a interface antecipa (conflito de horário, transições de consulta)
├── lib/            # datas, formatação, rótulos dos enums
├── tipos/          # tipos do domínio (dominio.ts) e formatos crus da API (api.ts)
└── estilos/        # tokens.css (variáveis do design system) e global.css (reset e base)
```

**Regras de dependência**, as mesmas do back-end: `ds/` não conhece o domínio; `modulos/` nunca importa de outro módulo (o que é compartilhado vai para `componentes/`); páginas só falam com a API por `src/api/vitalis.ts`.

### Camada de API

- `src/api/http.ts`: `fetch` com o prefixo `/api/v1`, transforma respostas de erro em `ErroApi` (`status`, `codigo`, `mensagem`, `detalhes`) e avisa o layout (`vitalis:dados-alterados`) depois de cada gravação, para atualizar os contadores do menu.
- `src/api/vitalis.ts`: uma função por endpoint de [`docs/api.md`](../docs/api.md). Normaliza o que a API devolve (horas `HH:mm:ss` viram `HH:mm`, datas e horas sem segundos, objetos aninhados de internação e procedimento).
- `src/api/useCarregar.ts`: `useCarregar` (carrega e recarrega uma tela) e `useAcao` (envia uma ação, guarda o erro e conta as falhas para liberar o botão de segurar de novo).
- `src/componentes/ErroApi.tsx`: o alerta padrão de erro da API e o estado de carregamento.

## CSS

Sem framework de CSS. Cada componente tem um **CSS Module** ao lado, com o mesmo nome:

```
Botao.tsx          →  import s from './Botao.module.css'
Botao.module.css   →  .primario { background: var(--brand); }
```

- As classes de um módulo só valem para aquele componente: não há colisão de nomes.
- Cor, fonte, raio e sombra vêm **sempre** de variáveis de [`src/estilos/tokens.css`](src/estilos/tokens.css). Nada de hex no CSS dos componentes.
- O tema escuro redefine as variáveis em `:root[data-theme='dark']`; os componentes não sabem que ele existe.
- Tons semânticos (status) usam `data-tom="ok"` no elemento e `var(--tom)`, `var(--tom-suave)`, `var(--tom-texto)` no CSS.
- Pontos de quebra: 640px, 768px, 1024px e 1280px (`min-width`).
- Utilitárias globais, poucas de propósito: `.tabular`, `.mono`, `.sr-only`, `.inicial-maiuscula`.

## Telas capturadas

Capturas das telas ligadas à API, em 1366 × 900, ficam em [`docs/telas/`](../docs/telas/).

## Design system

Documentado em [`docs/design-system.md`](../docs/design-system.md) e navegável em `/design-system`.
