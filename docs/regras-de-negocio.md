# Regras de negócio

As regras de negócio do enunciado e da fatia implementada, cada uma com dono,
mecanismo de garantia e cenário de teste.

> **Regra do repositório:** alterou uma regra? Este arquivo é atualizado no mesmo pull request.

---

## RN1 — Um paciente pode ter várias consultas e internações

**Dono:** [`pacientes`](../modulos/pacientes)

Um paciente acumula atendimentos ao longo do tempo. Nenhum atendimento anterior é sobrescrito ou removido quando um novo acontece.

| Garantia | Onde |
|---|---|
| Associação `1 → 0..*` de `Paciente` para `Consulta` e `Internacao` | Modelo |
| Paciente é desativado, nunca excluído fisicamente | Serviço |

**Cenário de teste:** um paciente com três consultas e duas internações devolve todos os cinco atendimentos ao ser consultado.

---

## RN2 — Toda consulta tem paciente e profissional responsável

**Dono:** [`consultas`](../modulos/consultas)

| Garantia | Onde |
|---|---|
| `paciente` e `profissional` são campos obrigatórios em `Atendimento` | Modelo |
| Validação de obrigatoriedade no DTO de entrada | Controller |
| Existência verificada antes de gravar | Serviço |
| Chave estrangeira não-nula | Banco |

**Cenário de teste:** agendar consulta sem profissional devolve `400`; com profissional inexistente devolve `404`.

---

## RN3 — Um profissional não pode ter dois atendimentos agendados no mesmo horário

**Dono:** [`consultas`](../modulos/consultas) e [`procedimentos`](../modulos/procedimentos)

A regra vale para consultas agendadas e procedimentos cirúrgicos. Ambos herdam
de `Atendimento`; internações também reutilizam a abstração, mas não ocupam a
agenda horária.

### O algoritmo

```
conflitaCom(outro) = this.getInicio() < outro.getFim()
                  && outro.getInicio() < this.getFim()
```

Dois intervalos se sobrepõem quando cada um começa antes do outro terminar. Um único método, herdado, cobre as modalidades de atendimento.

| Garantia | Onde |
|---|---|
| `Atendimento.conflitaCom(outro, recurso)` compara o recurso informado por uma `Function`, o intervalo e a situação de agenda | Modelo |
| `AgendaService` aplica a mesma comparação ao profissional, ao paciente e à sala cirúrgica antes de gravar ou iniciar | Serviço |
| Verificação de que o horário cai em uma janela de `Disponibilidade` | Serviço |
| Operações de agenda serializadas no serviço e gravadas no H2 | Serviço e banco |

**Exceção:** `AtendimentoIndisponivelException` (código `ATENDIMENTO_INDISPONIVEL`) → `409`

**Cenários de teste:**

| Existente | Novo | Resultado |
|---|---|---|
| 14:00–14:30 | 14:00–14:30 | conflito |
| 14:00–14:30 | 14:15–14:45 | conflito |
| 14:00–14:30 | 13:45–14:15 | conflito |
| 14:00–14:30 | 14:30–15:00 | **sem** conflito (fim é exclusivo) |
| 14:00–14:30 | 13:00–14:00 | **sem** conflito |
| consulta 14:00–14:30 | procedimento 14:10–15:10 com o mesmo cirurgião | conflito — a agenda cruza os dois tipos |

---

## RN4 — Toda internação tem paciente e quarto disponível

**Dono:** [`internacoes`](../modulos/internacoes)

| Garantia | Onde |
|---|---|
| `paciente` e `quarto` obrigatórios | Modelo |
| `InternacaoService` verifica `Quarto.estaDisponivel()` antes de reservar | Serviço |
| Um paciente não pode ter duas internações `ATIVA` | Serviço |

**Exceções:** `QuartoIndisponivelException` e `PacienteJaInternadoException` → `409`

**Cenário de teste:** internar em quarto `MANUTENCAO` é recusado; internar paciente que já está internado é recusado.

---

## RN5 — Um quarto nunca ultrapassa sua capacidade máxima

**Dono:** [`quartos`](../modulos/quartos)

| Garantia | Onde |
|---|---|
| `Quarto.ocupar()` recusa quando `getOcupacaoAtual() == capacidadeMaxima` | Modelo |
| `Quarto.ocupar()` recusa quando não há vaga disponível | Modelo |
| `getSituacao()` recalcula a situação a partir de bloqueio e ocupação | Modelo |

**Exceção:** `QuartoSemVagasException` (código `QUARTO_SEM_VAGAS`) → `409`

**Cenário de teste:** quarto com capacidade 2 e duas internações ativas recusa a terceira; após uma alta, aceita.

> A `situacao` do quarto é **derivada**, nunca digitada. Campo derivado não diverge da realidade.

---

## RN6 — O histórico de consultas e internações é preservado

**Dono:** [`historico`](../modulos/historico)

| Garantia | Onde |
|---|---|
| Cancelar é mudar o `status`, não excluir o registro | Serviço |
| Alta muda o status para `ALTA_CONCEDIDA` e mantém a internação | Modelo |
| `HistoricoMedico` é derivado dos dados já persistidos, sem duplicação | Serviço |

**Cenário de teste:** uma consulta cancelada continua aparecendo no histórico, com status `CANCELADA`.

---

## RN7 — Toda operação respeita disponibilidade de recursos e integridade dos dados

**Dono:** todos os módulos

| Garantia | Onde |
|---|---|
| Operações compostas são serializadas no estado em memória; com banco, devem usar transação | Serviço |
| Validação em quatro níveis: DTO, serviço, modelo e banco | Todas as camadas |
| Nenhuma regra implementada duas vezes | Fronteira de módulo |

**Cenário de teste:** se a atualização do quarto falhar durante uma internação, a internação não é criada.

---

## RN8 — A categoria do profissional define seus dados e responsabilidades

**Dono:** [`profissionais`](../modulos/profissionais)

`ProfissionalSaude` é abstrata e compartilha identidade e contato. Clínicos
gerais, especialistas e cirurgiões são tipos distintos; somente especialistas
possuem especialidade e somente cirurgiões podem responder por um procedimento
cirúrgico. O registro profissional é único, mesmo com diferenças de pontuação
ou caixa. Janelas do mesmo dia não podem se sobrepor.

**Cenário de teste:** um registro repetido com formatação diferente é recusado;
uma janela sobreposta no mesmo dia é recusada; clínico geral registra
encaminhamento e profissional de outra categoria não consegue fazê-lo.

---

## RN9 — Um procedimento só pode ser concluído depois de iniciado

**Dono:** [`procedimentos`](../modulos/procedimentos)

`ProcedimentoCirurgico` exige `Cirurgiao`, mantém observações pré e
pós-operatórias separadas, e guarda horários previsto e efetivo em campos
distintos. A transição `AGENDADO → CONCLUIDO` é proibida no próprio modelo.
Cancelamento só é permitido em `AGENDADO` ou `EM_ANDAMENTO`. A tabela de
transições fica em `StatusProcedimento`, que implementa `EstadoTransicionavel`
como `StatusConsulta`; transição recusada responde `409` (`TRANSICAO_INVALIDA`).

**Cenário de teste:** tentar concluir um procedimento agendado lança
`TransicaoInvalidaException` e não altera seu estado. `StatusProcedimentoTest`
cobre as 16 combinações de origem e destino.

---

## RN10 — Ocupação e situação do quarto refletem o estado real

**Dono:** [`quartos`](../modulos/quartos) e [`internacoes`](../modulos/internacoes)

A entrada, a alta e o cancelamento alteram juntos a internação e a ocupação do
quarto. O tipo do quarto limita a capacidade aceita (RN16, decisão registrada no
[ADR 0010](decisoes/0010-regras-de-capacidade-por-tipo-de-quarto.md), que
substitui o ADR 0008). Quarto desativado aparece com situação `DESATIVADO`, sem
vagas, e recusa novas internações.

**Cenário de teste:** capacidade 2 recusa a terceira internação; uma alta libera
uma vaga; manutenção, interdição ou desativação recusam novas internações.

---

## Regras da Sprint 3

### RN11: Atendimento especializado respeita a área do profissional

**Dono:** [`consultas`](../modulos/consultas)

`ConsultaEspecializada.validarCompatibilidade()` exige um `Especialista` cuja
especialidade seja a solicitada. Clínico geral, cirurgião ou especialista de
outra área recebem `ProfissionalIncompativelException` (`422`,
`PROFISSIONAL_INCOMPATIVEL`). A compatibilidade é verificada antes da agenda.

**Cenários de teste:** cardiologista atende cardiologia; pediatra e clínico geral
são recusados em cardiologia e neurologia (`CompatibilidadeProfissionalTest`).

### RN12: Procedimento cirúrgico só com profissional habilitado

**Dono:** [`procedimentos`](../modulos/procedimentos), usando
`ProfissionalService.buscarCirurgiao`.

Habilitado significa ser da categoria `CIRURGIAO` e estar ativo. Os demais
casos lançam `ProfissionalIncompativelException` (`422`).

### RN13: Paciente não tem atendimentos simultâneos

**Dono:** [`comum`](../modulos/comum) (`AgendaService`), aplicada por consultas e
procedimentos.

Consultas agendadas e procedimentos do mesmo paciente não podem se sobrepor,
mesmo com profissionais diferentes. Emergências e internações não ocupam a
agenda horária e por isso não entram na comparação. As emergências têm uma
regra própria: o paciente não pode ter duas abertas ao mesmo tempo (RN18).

### RN14: Sala cirúrgica sem dois procedimentos no mesmo período

**Dono:** [`procedimentos`](../modulos/procedimentos)

O procedimento recebe `salaCirurgica` (normalizada em caixa alta) e
`duracaoMinutos` (padrão 60). `ProcedimentoCirurgico.getLocalReservado()`
publica a sala e o `AgendaService` recusa sobreposição com outro procedimento
agendado ou em andamento na mesma sala. Cancelamento libera a sala.

### RN15: Internação, vagas e histórico

**Dono:** [`internacoes`](../modulos/internacoes) e [`quartos`](../modulos/quartos)

- `Quarto.ocupar()` recusa quarto lotado com `QuartoSemVagasException`; a
  ocupação nunca passa de `capacidadeMaxima`.
- A alta libera a vaga e o quarto volta a aparecer em `GET /quartos/disponiveis`.
- Um paciente com internação `ATIVA` não pode ser internado de novo
  (`PacienteJaInternadoException`).
- `GET /internacoes/historico?pacienteId=` devolve entrada, saída e quarto de
  cada internação, inclusive as encerradas.
- O cancelamento de uma internação `ATIVA` também libera a vaga (RN19).

## Regras posteriores à entrega

### RN16: Capacidade compatível com o tipo do quarto

**Dono:** [`quartos`](../modulos/quartos)

Cada `TipoQuarto` declara a faixa de leitos que admite e a valida em
`validarCapacidade`:

| Tipo | Leitos aceitos |
|---|---|
| `ENFERMARIA` | de 2 a 6 |
| `APARTAMENTO` | 1 ou 2 |
| `UTI` | 1 |
| `ISOLAMENTO` | 1 |

O cadastro (`POST /quartos`) e a edição (`PUT /quartos/{id}`) recusam
capacidade fora da faixa com `TipoQuartoIncompativelException` (`422`,
`TIPO_QUARTO_INCOMPATIVEL`). A validação fica no serviço e não na reconstrução
do quarto: quartos gravados antes da regra continuam sendo carregados do banco
e só precisam ser enquadrados quando forem editados
([ADR 0010](decisoes/0010-regras-de-capacidade-por-tipo-de-quarto.md)).

**Cenários de teste:** limites de cada tipo (`TipoQuartoTest`); quarto antigo
fora da regra restaurado após reiniciar (`PersistenciaTest`); `422` pela API
(`ComplementosApiTest`).

### RN17: Quarto ocupado não é editado nem desativado

**Dono:** [`quartos`](../modulos/quartos)

`PUT /quartos/{id}` e `DELETE /quartos/{id}` exigem o quarto sem internação
ativa; caso contrário lançam `QuartoOcupadoException` (`409`,
`QUARTO_OCUPADO`). A desativação é lógica: o quarto continua acessível pelo id
e no histórico de internações, mas sai das listagens, das vagas disponíveis e
dos indicadores de ocupação, e recusa internação ou transferência
(`QuartoIndisponivelException`). O número de quarto desativado continua
reservado.

**Cenários de teste:** `EdicaoDesativacaoQuartoTest`, `PersistenciaTest` e
`ComplementosApiTest`.

### RN18: Uma emergência aberta por paciente

**Dono:** [`consultas`](../modulos/consultas)

`ConsultaService.EMERGENCIA_EM_ABERTO` identifica emergências `AGUARDANDO` ou
`EM_ATENDIMENTO`. Se o paciente já tem uma, a nova emergência é recusada com
`AtendimentoIndisponivelException` (`409`, `ATENDIMENTO_INDISPONIVEL`), com a
orientação "Conclua ou cancele a emergência aberta do paciente antes de
registrar outra" em `detalhes`. Depois da conclusão ou do cancelamento da
anterior, uma nova é aceita.

**Cenários de teste:** `FilaEmergenciaTest` e `EmergenciaApiTest`.

### RN19: Cancelamento de internação libera a vaga

**Dono:** [`internacoes`](../modulos/internacoes)

`PATCH /internacoes/{id}/cancelamento` leva uma internação `ATIVA` a
`CANCELADA`, registra o momento em `dataEfetivaAlta` e libera o leito. O
registro é preservado no histórico e, depois de reiniciar a API, não volta a
ocupar o quarto. Internação com alta, transferida ou já cancelada recusa o
cancelamento com `TransicaoInvalidaException` (`409`).

**Cenários de teste:** `CancelamentoInternacaoTest`, `PersistenciaTest` e
`ComplementosApiTest`.

### RN20: Profissional desativado sai da agenda nova

**Dono:** [`profissionais`](../modulos/profissionais)

`DELETE /profissionais/{id}` marca o profissional como inativo sem apagar
disponibilidades, encaminhamentos nem atendimentos anteriores. Inativo, ele não
recebe consultas (`PARTICIPANTE_INATIVO`, `409`) nem procedimentos (RN12) e não
aparece em `GET /profissionais/disponiveis`. Um `PUT` com `ativo: true` o
reativa; um `PUT` sem o campo `ativo` mantém a situação atual.

`GET /profissionais/disponiveis` combina quatro `Predicate`: profissional
ativo (`ProfissionalCadastroService.ATIVO`), área de atuação (`naArea`, que usa
`ProfissionalSaude.atuaNaArea`), janela de disponibilidade que contém o período
(`ProfissionalDisponivelService.atendeEm`) e agenda livre no período
(`livreNaAgenda`, que consulta o `AgendaService`). Período ausente ou com fim
antes do início responde `400`.

**Cenários de teste:** `DesativacaoProfissionalTest`,
`ProfissionaisDisponiveisTest` e `ComplementosApiTest`.

### RN21: Encaminhamento exige paciente cadastrado

**Dono:** [`profissionais`](../modulos/profissionais), consultando
[`pacientes`](../modulos/pacientes)

`POST /profissionais/{id}/encaminhamentos` busca o paciente antes de registrar
o encaminhamento. Paciente inexistente responde `404`
(`RecursoNaoEncontradoException`) e nada é gravado.

**Cenários de teste:** `ProfissionalServiceTest` e `ComplementosApiTest`.

### RN22: Paciente internado não é desativado

**Dono:** [`pacientes`](../modulos/pacientes), consultando
[`internacoes`](../modulos/internacoes)

`DELETE /pacientes/{id}` pergunta a `PacienteInternacaoService` se o paciente
tem internação `ATIVA`. Se tiver, `PacienteService.desativar` lança
`PacienteComInternacaoAtivaException` (`409`, `PACIENTE_COM_INTERNACAO_ATIVA`),
com a orientação de registrar a alta ou o cancelamento em `detalhes`, e o
cadastro continua ativo. Depois da alta ou do cancelamento, a desativação é
aceita. A transferência não basta, porque abre uma internação ativa no quarto
novo.

A interface `PacienteInternacaoService` fica no módulo `pacientes` e é
implementada por `InternacaoService`, o mesmo método que impede internar duas
vezes o mesmo paciente (RN15). Assim `pacientes` não acessa o repositório de
internações e a regra não é escrita duas vezes (RN7).

| Garantia | Onde |
|---|---|
| `PacienteService.desativar` consulta `possuiInternacaoAtiva` antes de desativar | Serviço |
| `InternacaoService.possuiInternacaoAtiva` olha só as internações `ATIVA` | Serviço |
| `GlobalExceptionHandler` traduz para `409` com orientação em `detalhes` | Controller |

**Cenários de teste:** `PacienteServiceTest`, `CancelamentoInternacaoTest`,
`GlobalExceptionHandlerTest` e `ComplementosApiTest`.

### Consultas, filtros e indicadores com interfaces funcionais

`comum/service/Filtros` concentra as operações genéricas:
`igual(Function, valor)` cria um `Predicate` que ignora valor nulo,
`entre(Function, inicio, fim)` filtra por período, `aplicar(itens, Predicate,
Comparator, Function)` filtra, ordena e projeta, e `contarPor(itens, Predicate,
Function)` agrupa com `Collectors.groupingBy`. Os serviços expõem
`consultar(Predicate, Comparator, Function)` e montam os critérios a partir dos
parâmetros, sem um método por critério. A fila de emergência usa o `Comparator`
`ConsultaService.POR_PRIORIDADE`; os quartos disponíveis usam
`QuartoService.POR_MAIS_VAGAS`.

| Pergunta | Rota | Comportamentos usados |
|---|---|---|
| Atendimentos de um paciente | `GET /pacientes/{id}/historico`, `GET /atendimentos?pacienteId=` | `Filtros.igual`, `MAIS_RECENTES_PRIMEIRO` |
| Consultas por profissional | `GET /consultas?profissionalId=` | `Filtros.igual` |
| Atendimentos por situação | `GET /atendimentos?situacao=`, `GET /consultas?status=` | `Filtros.igual` |
| Quartos disponíveis | `GET /quartos/disponiveis` | `Quarto::estaDisponivel`, `POR_MAIS_VAGAS` |
| Quartos ativos | `GET /quartos` | `QuartoService.ATIVO`, `Filtros.igual`, `POR_NUMERO` |
| Profissionais disponíveis por área | `GET /profissionais/disponiveis` | `ATIVO.and(naArea).and(atendeEm).and(livreNaAgenda)`, `POR_NOME` |
| Emergência por prioridade | `GET /consultas/emergencias` | `POR_PRIORIDADE` |
| Consultas realizadas no período | `GET /indicadores/consultas-realizadas` | `IndicadorService.REALIZADA`, `Filtros.entre` |
| Atendimentos por modalidade | `GET /indicadores/atendimentos-por-modalidade` | `Filtros.contarPor(..., Atendimento::getModalidadeAtendimento)` |
| Quartos disponíveis e ocupados | `GET /indicadores/ocupacao-quartos` | `QuartoService.ATIVO`, `Collectors.partitioningBy(Quarto::estaDisponivel)` |
| Atendimentos por profissional | `GET /indicadores/atendimentos-por-profissional` | `Filtros.contarPor(..., profissional)` |

## Rastreabilidade

### Modalidades da Sprint 2 (issue #8)

### Estados da consulta (issue #9)

| De | Para |
|---|---|
| AGENDADA | CONFIRMADA, CANCELADA, NAO_COMPARECEU |
| CONFIRMADA | EM_ATENDIMENTO, CANCELADA, NAO_COMPARECEU |
| EM_ATENDIMENTO | CONCLUIDA, CANCELADA |
| CONCLUIDA, CANCELADA, NAO_COMPARECEU | Nenhum (finais) |

Esta é a tabela proposta na issue #9, adotada nesta implementação; a issue #4
ainda não contém confirmação do grupo. `Transicoes` valida antes da atribuição;
tentativas inválidas retornam 409 e preservam estado e observações. Observações
médicas são registradas na conclusão ou depois dela. Cancelamento e falta liberam
a agenda sem excluir o registro.

### Validações das modalidades

- Rotina e especializada exigem que o intervalo inteiro caiba na disponibilidade.
- Especializada também exige a mesma `Especialidade` do profissional (422).
- Paciente e profissional precisam estar ativos em todas as modalidades.
- Emergência é imediata: não consulta nem reserva a agenda de agendamentos.
- `AgendaService` reúne as implementações de `FonteAgenda` de cada módulo e usa
  exclusivamente `Atendimento.conflitaCom`. Cirurgias e internações devem publicar
  seus intervalos por essa interface; consultas não acessam seus repositórios.
- Intervalos adjacentes são aceitos. A comparação é por profissional, inclusive
  quando os identificadores dos atendimentos coincidem entre módulos.

### Emergência e fila (issue #10)

- Prioridades são `BAIXA`, `MODERADA`, `ALTA`, `CRITICA`, com peso explícito.
- A chegada é registrada pelo servidor; não aceita data/horário de agendamento.
- A presença é confirmada na chegada por transição validada. A projeção na API é
  `AGUARDANDO`; pode iniciar diretamente, concluir depois do início ou cancelar.
- A emergência não admite confirmação repetida nem não comparecimento.
- O filtro `modalidade=EMERGENCIA` ordena por gravidade decrescente e chegada
  crescente, com ID crescente como último desempate. Pode filtrar `AGUARDANDO`,
  `EM_ATENDIMENTO`, `CONCLUIDA` e `CANCELADA`.
- `AGUARDANDO` exige o filtro explícito de emergência. Os demais estados seguem
  os seis valores da consulta; não há valores textuais livres.
- Início e conclusão registram seus momentos, sem permitir tempos invertidos.
- A fila inclui apenas os registros do grupo solicitado; a conclusão e o
  cancelamento preservam o registro para consulta.
- O paciente tem no máximo uma emergência `AGUARDANDO` ou `EM_ATENDIMENTO`
  (RN18).

| Regra | Módulo dono | Exceção | HTTP |
|---|---|---|---|
| RN1 | `pacientes` | — | — |
| RN2 | `consultas` | `DadosInvalidosException` | 400 |
| RN3 | `consultas`, `procedimentos` | `AtendimentoIndisponivelException` | 409 |
| RN4 | `internacoes` | `QuartoIndisponivelException` | 409 |
| RN5 | `quartos` | `QuartoSemVagasException` | 409 |
| RN6 | `historico` | — | — |
| RN7 | todos | `RegraDeNegocioException` | 409 |
| RN8 | `profissionais` | `RegistroProfissionalDuplicadoException`, `ConflitoDisponibilidadeException` | 409 |
| RN9 | `procedimentos` | `TransicaoInvalidaException` | 409 |
| RN10 | `quartos`, `internacoes` | `QuartoIndisponivelException`, `QuartoSemVagasException` | 409 |
| RN11 | `consultas` | `ProfissionalIncompativelException` | 422 |
| RN12 | `procedimentos`, `profissionais` | `ProfissionalIncompativelException` | 422 |
| RN13 | `consultas`, `procedimentos` | `AtendimentoIndisponivelException` | 409 |
| RN14 | `procedimentos` | `AtendimentoIndisponivelException` | 409 |
| RN15 | `internacoes` | `PacienteJaInternadoException` | 409 |
| RN16 | `quartos` | `TipoQuartoIncompativelException` | 422 |
| RN17 | `quartos` | `QuartoOcupadoException` | 409 |
| RN18 | `consultas` | `AtendimentoIndisponivelException` | 409 |
| RN19 | `internacoes` | `TransicaoInvalidaException` | 409 |
| RN20 | `profissionais` | `CondicaoAtendimentoException`, `ProfissionalIncompativelException`, `DadosInvalidosException` | 409, 422, 400 |
| RN21 | `profissionais`, `pacientes` | `RecursoNaoEncontradoException` | 404 |
| RN22 | `pacientes`, `internacoes` | `PacienteComInternacaoAtivaException` | 409 |
