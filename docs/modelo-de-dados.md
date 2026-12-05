# Modelo de dados

Como o domínio descrito no [diagrama de classes](diagrama-de-classes.md) vira armazenamento.

> **Implementado na Sprint 3:** banco relacional H2 em arquivo (`./data/vitalis`), mapeado com Spring Data JPA. Veja a seção [Implementação atual](#implementação-atual) e o [ADR 0009](decisoes/0009-persistencia-h2-com-registros.md). As seções seguintes registram as duas traduções avaliadas antes da escolha.

## Implementação atual

Cada tabela é mapeada por uma classe `*Registro` no pacote `repository` do
módulo dono. O modelo de domínio não recebe anotações JPA.

| Tabela | Registro | Colunas principais | Restrições e índices |
|---|---|---|---|
| `paciente` | `PacienteRegistro` | `id`, `nome`, `cpf`, `data_nascimento`, `telefone`, `email`, `ativo`, `endereco_*` | `cpf` único |
| `profissional` | `ProfissionalRegistro` | `id`, `tipo`, `nome`, `registro_profissional`, `especialidade`, `area_cirurgica`, `ativo` | `registro_profissional` único |
| `disponibilidade` | coleção de `ProfissionalRegistro` | `profissional_id`, `ordem`, `disponibilidade_id`, `dia_semana`, `hora_inicio`, `hora_fim` | chave (`profissional_id`, `ordem`) |
| `encaminhamento` | coleção de `ProfissionalRegistro` | `clinico_geral_id`, `ordem`, `paciente_id`, `especialidade`, `motivo` | chave (`clinico_geral_id`, `ordem`) |
| `quarto` | `QuartoRegistro` | `id`, `numero`, `andar`, `capacidade_maxima`, `tipo`, `bloqueio` | `numero` único |
| `consulta` | `ConsultaRegistro` | `id`, `modalidade`, `paciente_id`, `profissional_id`, `inicio`, `duracao_minutos`, `especialidade`, `prioridade`, `status`, `observacoes`, `iniciado_em`, `concluido_em` | índices (`profissional_id`, `inicio`) e (`paciente_id`, `inicio`) |
| `procedimento_cirurgico` | `ProcedimentoRegistro` | `id`, `paciente_id`, `cirurgiao_id`, `sala_cirurgica`, `duracao_minutos`, `data_hora_prevista`, `data_hora_efetiva`, `data_hora_conclusao`, `status` | índices (`sala_cirurgica`, `data_hora_prevista`) e (`cirurgiao_id`, `data_hora_prevista`) |
| `internacao` | `InternacaoRegistro` | `id`, `paciente_id`, `profissional_id`, `quarto_id`, `data_entrada`, `data_prevista_alta`, `data_efetiva_alta`, `motivo`, `status` | índices (`quarto_id`, `status`) e (`paciente_id`, `status`) |

A ocupação do quarto **não é coluna**: é recalculada ao iniciar a partir das
internações `ATIVA`, o que impede contador divergente. O histórico de
internações é a própria tabela `internacao` (entrada, saída e quarto), lida por
`GET /internacoes/historico`. Os indicadores gerenciais são calculados na
leitura e não têm tabela.

## Entidades e chaves

| Entidade | Chave primária | Chaves únicas | Chaves estrangeiras |
|---|---|---|---|
| `paciente` | `id` | `cpf` | — |
| `profissional` | `id` | `registro_profissional` | — |
| `disponibilidade` | `id` | (`profissional_id`, `dia_semana`, `hora_inicio`) | `profissional_id` |
| `encaminhamento` | `id` | — | `paciente_id`, `clinico_geral_id` |
| `procedimento_cirurgico` | `id` | — | `paciente_id`, `cirurgiao_id` |
| `consulta` | `id` | (`profissional_id`, `data`, `horario`) | `paciente_id`, `profissional_id` |
| `internacao` | `id` | — | `paciente_id`, `profissional_id`, `quarto_id` |
| `quarto` | `id` | `numero` | — |
| `registro_clinico` | `id` | — | `atendimento_id`, `autor_id` |

`historico_medico` **não tem tabela** — é derivado em tempo de leitura. Veja o [módulo `historico`](../modulos/historico).

## Relacional

### Herança de `Pessoa`

Estratégia: **uma tabela por subclasse** (`paciente` e `profissional` separadas, cada uma com as colunas herdadas).

| Alternativa | Por que não |
|---|---|
| Tabela única com discriminador | Metade das colunas sempre nula; CPF não poderia ser obrigatório |
| Tabela de `pessoa` + tabelas filhas | Todo acesso vira `JOIN`, sem ganho real — paciente e profissional quase nunca são consultados juntos |

### Herança de `Atendimento`

Mesma estratégia: `consulta`, `internacao` e `procedimento_cirurgico` são
tabelas independentes. As últimas compartilham a abstração no domínio, mas
mantêm os próprios atributos e estados.

A verificação de conflito da **RN3** precisa varrer as duas — resolvida por uma consulta que une os intervalos das duas tabelas para o mesmo profissional.

### `Endereco`

Colunas embutidas na tabela `paciente` (`endereco_logradouro`, `endereco_cidade`, …). É um objeto de valor: não tem identidade nem vida própria.

### Índices que importam

| Índice | Por quê |
|---|---|
| `paciente(cpf)` único | RN — não existem dois cadastros da mesma pessoa |
| `profissional(registro_profissional)` único | Mesmo motivo |
| `quarto(numero)` único | Identificação do leito |
| `consulta(profissional_id, data, horario)` | RN3 — é a busca de conflito, roda em todo agendamento |
| `internacao(quarto_id, status)` | RN5 — conta ocupação atual do quarto |
| `internacao(paciente_id, status)` | Paciente já internado |
| `consulta(paciente_id, data DESC)` | Histórico do paciente |

## Não relacional (documentos)

Se a escolha for MongoDB:

| Coleção | Contém |
|---|---|
| `pacientes` | Paciente com `endereco` embutido |
| `profissionais` | Categoria discriminadora, atributos por subtipo e `disponibilidades` embutidas |
| `encaminhamentos` | Encaminhamento com referência a paciente e clínico geral |
| `procedimentos_cirurgicos` | Procedimento com referência a paciente e cirurgião |
| `consultas` | Documento próprio, com referência a paciente e profissional |
| `internacoes` | Documento próprio, com referência a paciente, profissional e quarto |
| `quartos` | Documento próprio |
| `registros_clinicos` | Documento próprio, com referência ao atendimento |

**O que embutir e o que referenciar:**

- `endereco` e `disponibilidades` são **embutidos** — não fazem sentido sozinhos e são lidos junto com o dono
- Consultas e internações são **referenciadas** — crescem sem limite ao longo dos anos, e um documento de paciente com dez anos de atendimentos ficaria grande e lento

**O custo:** sem transação entre coleções por padrão, a RN5 (capacidade do quarto) precisa de cuidado explícito — duas internações simultâneas poderiam ver o mesmo quarto como disponível. Resolvível com operação atômica de incremento e verificação, mas é trabalho que o relacional entrega de graça.

## Integridade que o banco garante sozinho

| Garantia | Relacional | Documentos |
|---|---|---|
| CPF único | índice único | índice único |
| Consulta sem paciente | chave estrangeira | validação de schema |
| Quarto além da capacidade | restrição + transação | operação atômica manual |
| Atomicidade da internação | transação | transação multi-documento (requer replica set) |
