# Módulo `procedimentos`

Registro e ciclo de vida dos procedimentos cirúrgicos.

## Responsabilidade

Manter dados pré e pós-operatórios, distinguir horário previsto do efetivo e
garantir que somente um `Cirurgiao` seja responsável pelo procedimento.

## Ciclo de vida

```mermaid
stateDiagram-v2
    [*] --> AGENDADO
    AGENDADO --> EM_ANDAMENTO
    EM_ANDAMENTO --> CONCLUIDO
    AGENDADO --> CANCELADO
    EM_ANDAMENTO --> CANCELADO
```

`concluir()` exige estado `EM_ANDAMENTO` no próprio modelo, não apenas no
controller. A tabela de transições fica em `StatusProcedimento`, que implementa
`EstadoTransicionavel` como `StatusConsulta`; o modelo pergunta
`status.permite(destino)` e transição recusada responde `409`
(`TRANSICAO_INVALIDA`). A consulta de procedimentos associados a um cirurgião é exposta
por `GET /api/v1/profissionais/{id}/procedimentos-cirurgicos`.
O cadastro e o início validam conflitos com consultas e procedimentos na agenda
compartilhada, sem reservar horário para internações.

## Dependências

`pacientes` · `profissionais` · `consultas` · `comum`
