# Módulo `quartos`

Onde o paciente fica.

## Responsabilidade

Gerenciar os leitos do hospital: identificação, andar, capacidade e situação de ocupação. É a única fonte da verdade sobre **se existe vaga** — nenhum outro módulo decide isso por conta própria.

## Entidades

| Entidade | Atributos principais |
|---|---|
| `Quarto` | `numero`, `andar`, `capacidadeMaxima`, `tipo`, `situacao`, `ativo` |
| `TipoQuarto` *(enumeração)* | `ENFERMARIA`, `APARTAMENTO`, `UTI`, `ISOLAMENTO`, cada um com sua faixa de capacidade |
| `SituacaoQuarto` *(enumeração)* | `DISPONIVEL`, `OCUPADO`, `MANUTENCAO`, `INTERDITADO`, `DESATIVADO` |

## Regras que este módulo garante

| # | Regra | Como |
|---|---|---|
| **RN5** | Um quarto nunca ultrapassa sua capacidade máxima | `ocupar()` lança `QuartoSemVagasException` se não houver vaga |
| — | O número do quarto é único | Serviço de cadastro |
| — | A situação é **derivada**, não digitada | `getSituacao()` combina bloqueio administrativo e ocupação atual |
| — | Quarto em `MANUTENCAO` ou `INTERDITADO` não recebe paciente | `estaDisponivel()` devolve `false` |
| **RN16** | A capacidade cabe na faixa do tipo do quarto | `TipoQuarto.validarCapacidade()` no cadastro e na edição lança `TipoQuartoIncompativelException` (`422`) |
| **RN17** | Quarto com internação ativa não é editado nem desativado | `Quarto.redefinir()` e `Quarto.desativar()` lançam `QuartoOcupadoException` (`409`) |
| **RN17** | Quarto desativado não recebe paciente | `estaDisponivel()` devolve `false` e `ocupar()` lança `QuartoIndisponivelException` |

### Por que a situação é derivada

`situacao` nunca é escrita à mão. Ela é recalculada a partir da ocupação real:

```
estaDisponivel() = ativo
                && bloqueio não é MANUTENCAO nem INTERDITADO
                && getOcupacaoAtual() < capacidadeMaxima
```

Se `situacao` fosse um campo editável, mais cedo ou mais tarde ele discordaria da realidade — um quarto marcado como disponível e cheio de pacientes. Campo derivado não mente.

### Capacidade por tipo de quarto

O tipo limita quantos leitos o quarto pode ter. A regra mora no próprio enum
`TipoQuarto` (`getCapacidadeMinima()`, `getCapacidadeMaxima()`,
`admiteCapacidade()` e `validarCapacidade()`):

| Tipo | Leitos aceitos |
|---|---|
| `ENFERMARIA` | de 2 a 6 |
| `APARTAMENTO` | 1 ou 2 |
| `UTI` | 1 |
| `ISOLAMENTO` | 1 |

`QuartoService` valida a faixa no cadastro e na edição. A reconstrução a partir
do banco não valida, para que quartos gravados antes da regra continuem
carregando; eles só precisam ser enquadrados quando forem editados. A decisão
está no [ADR 0010](../../docs/decisoes/0010-regras-de-capacidade-por-tipo-de-quarto.md),
que substitui o ADR 0008.

### Desativação

`DELETE /quartos/{id}` não apaga o quarto, porque as internações antigas
apontam para ele. `desativar()` marca `ativo = false`; a situação passa a
`DESATIVADO`, as vagas a zero e o quarto sai de `GET /quartos`, de
`GET /quartos/disponiveis` e dos indicadores. `GET /quartos/{id}` e
`GET /quartos?situacao=DESATIVADO` continuam mostrando o quarto. A coluna
`ativo` nula em bancos antigos é lida como quarto ativo.

## Endpoints

| Método | Rota | O que faz |
|---|---|---|
| `POST` | `/quartos` | Cadastra um quarto |
| `GET` | `/quartos/{id}` | Busca por identificador |
| `GET` | `/quartos?situacao=DISPONIVEL&andar=&tipo=` | Lista os quartos ativos com filtros |
| `GET` | `/quartos/disponiveis?tipo=&andar=` | Quartos com vaga, do mais livre para o menos livre |
| `GET` | `/quartos/{id}/ocupacao` | Ocupação atual e vagas restantes |
| `PUT` | `/quartos/{id}` | Edita número, andar, capacidade e tipo de quarto sem internação ativa |
| `DELETE` | `/quartos/{id}` | Desativa o quarto sem internação ativa (desativação lógica) |
| `PATCH` | `/quartos/{id}/situacao` | Coloca em manutenção ou libera |

## Dependências

`comum`

## O que **não** pertence aqui

- Internar o paciente — é do módulo [`internacoes`](../internacoes). Este módulo diz **se cabe**; o outro decide **quem entra**.
