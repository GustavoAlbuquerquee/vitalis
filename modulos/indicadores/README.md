# Módulo `indicadores`

Números de gestão do hospital, calculados na leitura a partir do que os outros
módulos já gravaram.

## Responsabilidade

Responder às perguntas gerenciais da Sprint 3 sem duplicar dados e sem um
método por critério. `IndicadorService` recebe comportamentos (`Predicate` para
o recorte, `Function` para o agrupamento) e delega a contagem a
`comum.service.Filtros`, que usa `Collectors.groupingBy` e `counting`.

| Indicador | Método | Rota |
|---|---|---|
| Consultas realizadas no período | `consultasRealizadas(inicio, fim)` | `GET /indicadores/consultas-realizadas` |
| Atendimentos por modalidade | `atendimentosPorModalidade(inicio, fim)` | `GET /indicadores/atendimentos-por-modalidade` |
| Quartos disponíveis e ocupados | `ocupacaoQuartos()` | `GET /indicadores/ocupacao-quartos` |
| Atendimentos por profissional | `atendimentosPorProfissional(inicio, fim)` | `GET /indicadores/atendimentos-por-profissional` |
| Painel com os quatro | `painel(inicio, fim)` | `GET /indicadores` |

Os métodos genéricos `contarAtendimentos(Predicate)`,
`agruparAtendimentos(Predicate, Function)` e `agruparQuartos(Predicate, Function)`
permitem novos indicadores sem novo código de contagem.

`ocupacaoQuartos()` considera só os quartos ativos (`QuartoService.ATIVO`):
quartos desativados com `DELETE /quartos/{id}` não entram nas contagens.

## Dependências

`historico` · `consultas` · `quartos` · `comum`

## O que **não** pertence aqui

- Alterar qualquer atendimento ou quarto: este módulo só lê.
- Guardar contadores: todo número é recalculado, então nunca diverge do dado real.
