# ADR 0010: Regras de capacidade por tipo de quarto

**Status:** aceita (substitui a [ADR 0008](0008-regra-tipo-quarto-informativo.md))
**Data:** 2026-12-07

## Contexto

A entrega 4 da Sprint 2 pede "regras de negócio relacionadas aos tipos de
quartos". A ADR 0008 tratou o tipo como informativo porque o enunciado não
define quais seriam essas regras. A revisão das Sprints 2 e 3 apontou que isso
deixa a entrega sem nenhuma regra por tipo: `TipoQuarto` era só uma lista de
nomes, e um quarto de UTI com seis leitos ou uma enfermaria com um leito eram
aceitos sem questionamento.

Continuamos sem uma política clínica fornecida pelo professor, então a regra
precisa ser simples, verificável e fácil de defender, sem inventar critérios de
admissão que dependam de dados que o sistema não guarda (diagnóstico, indicação
de isolamento, gravidade).

## Alternativas consideradas

| Alternativa | Por que não |
|---|---|
| Manter o tipo informativo (ADR 0008) | Não atende a entrega 4 da Sprint 2 |
| Critérios de admissão por tipo (UTI só com prioridade crítica, isolamento só com indicação) | Exigem dados clínicos que a internação não registra; seria uma regra sem base no enunciado |
| Tabela de limites no serviço de quartos (`if` por tipo) | Espalha o conhecimento do tipo fora do próprio tipo e cresce a cada novo tipo |
| Subclasses de `Quarto` por tipo | Hierarquia pesada para uma diferença que é só de dados; complicaria a persistência e a troca de tipo na edição |

## Decisão

Cada tipo define a faixa de leitos que um quarto daquele tipo pode ter, e a
regra mora no próprio enum `TipoQuarto`, como atributos de cada constante:

| Tipo | Capacidade mínima | Capacidade máxima | Motivo |
|---|---|---|---|
| `ENFERMARIA` | 2 | 6 | Enfermaria é coletiva por definição; acima de seis leitos o quarto vira um salão difícil de assistir |
| `APARTAMENTO` | 1 | 2 | Acomodação privativa, no máximo compartilhada por dois pacientes |
| `UTI` | 1 | 1 | Leito de terapia intensiva é individual (box com monitorização própria) |
| `ISOLAMENTO` | 1 | 1 | O objetivo do isolamento é não dividir o ambiente com outro paciente |

- `TipoQuarto.admiteCapacidade(int)` responde se a capacidade cabe na faixa e
  `TipoQuarto.validarCapacidade(int)` lança `TipoQuartoIncompativelException`
  quando não cabe.
- A exceção é uma regra de negócio com status `422` e código
  `TIPO_QUARTO_INCOMPATIVEL`, tratada no `GlobalExceptionHandler` com o mesmo
  formato de erro dos demais casos e uma orientação em `detalhes`.
- A validação acontece no cadastro (`POST /quartos`) e na alteração
  (`PUT /quartos/{id}`). A restauração do banco não valida o tipo: um quarto
  gravado antes desta decisão continua sendo carregado, aparece nas listagens e
  recebe internações dentro da capacidade gravada. Para alterá-lo, é preciso
  enquadrá-lo na regra.
- A capacidade continua sendo um atributo do quarto. O tipo limita a faixa, mas
  não fixa o valor.

## Consequências

- A regra por tipo fica em um único lugar. Um novo tipo de quarto declara sua
  própria faixa, sem mexer no serviço.
- A carga inicial de demonstração foi ajustada: a UTI 301 passou de 2 para 1
  leito.
- Testes que criavam enfermarias de um leito passaram a criar apartamentos.
- Um banco local antigo pode conter quartos fora da regra. Eles não impedem a
  API de subir e só precisam ser corrigidos se forem editados.
- Se o professor definir regras clínicas por tipo, elas entram como novos
  comportamentos do enum em uma nova ADR.
