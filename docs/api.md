# API

Contrato REST do Vitalis. Os módulos de pacientes, profissionais, consultas,
quartos, internações e procedimentos cirúrgicos gravam no banco H2 em arquivo
(`./data/vitalis`) e reconstroem o estado ao reiniciar. Veja o
[ADR 0009](decisoes/0009-persistencia-h2-com-registros.md).

**Base:** `/api/v1`

## Convenções

| Assunto | Decisão |
|---|---|
| Formato | JSON, UTF-8 |
| Datas | ISO-8601 (`2026-03-14`, `2026-03-14T09:30:00`) |
| Paginação | `?page=0&size=20&sort=nome,asc` |
| Criação | `201` com `Location` apontando para o recurso |
| Mudança de estado | `PATCH` em sub-recurso (`/consultas/{id}/realizacao`), não `PUT` na raiz |
| Remoção lógica | `DELETE` desativa ou cancela; nada é apagado fisicamente |

## Pacientes

| Método | Rota | Resposta |
|---|---|---|
| `POST` | `/pacientes` | `201` · `409` se CPF duplicado |
| `GET` | `/pacientes/{id}` | `200` · `404` |
| `GET` | `/pacientes?nome=&cpf=` | `200` paginado |
| `PUT` | `/pacientes/{id}` | `200` · `404` |
| `DELETE` | `/pacientes/{id}` | `204` |
| `GET` | `/pacientes/{id}/historico` | `200` · `404` |

## Profissionais

| Método | Rota | Resposta |
|---|---|---|
| `POST` | `/profissionais` | `201` · `409` se registro duplicado |
| `GET` | `/profissionais/{id}` | `200` · `404` |
| `GET` | `/profissionais?especialidade=&tipo=` | `200` |
| `PUT` | `/profissionais/{id}` | `200` · `404` |
| `POST` | `/profissionais/{id}/disponibilidades` | `201` · `409` se sobrepõe janela existente |
| `POST` | `/profissionais/{id}/encaminhamentos` | `201` · clínico geral encaminha paciente |
| `GET` | `/profissionais/{id}/encaminhamentos` | `200` |
| `GET` | `/profissionais/{id}/agenda?data=` | `200` · janelas disponíveis na data |

`POST /profissionais` recebe `tipo` como `CLINICO_GERAL`, `ESPECIALISTA` ou
`CIRURGIAO`. Especialistas informam `especialidade`; cirurgiões informam
`areaCirurgica`. O registro é único independentemente de pontuação ou caixa.
As janelas usam `diaSemana`, `horaInicio` e `horaFim`, e intervalos sobrepostos
no mesmo dia são recusados. A agenda retorna essas janelas para a data
solicitada; consultas e procedimentos agendados também verificam conflitos de
horário. Internações mantêm referências tipadas ao paciente e ao profissional.

## Consultas — implementado na Sprint 2

Base: `/api/v1`. A listagem de consultas retorna um array (a paginação geral
continua prevista para integração futura).

| Método | Rota | Resposta |
|---|---|---|
| POST | /consultas | 201 + Location; 400 formato; 404 cadastro inexistente; 409 horário ocupado (`ATENDIMENTO_INDISPONIVEL`) ou fora da disponibilidade; 422 especialidade incompatível (`PROFISSIONAL_INCOMPATIVEL`) |
| GET | /consultas/{id} | 200; 404 |
| GET | /consultas/emergencias?status= | 200; fila de emergência ordenada pela prioridade |
| GET | /consultas?profissionalId=&pacienteId=&data=&status=&modalidade= | 200 |
| PATCH | /consultas/{id}/confirmacao | 200; 409 transição inválida |
| PATCH | /consultas/{id}/inicio | 200; 409 |
| PATCH | /consultas/{id}/conclusao | 200; 409 |
| PATCH | /consultas/{id}/nao-comparecimento | 200; 409 |
| PATCH | /consultas/{id}/observacoes | 200; 409 se ainda não concluída |
| DELETE | /consultas/{id} | 204; 409 se estado final — cancela sem excluir |

Conclusão e observações recebem `{"observacoes": "Avaliação registrada"}`.
A conclusão aceita `{}` quando não há observações.

Exemplo de rotina (especializada acrescenta `especialidade`, compatível com o profissional):

```json
{
  "modalidade": "ROTINA",
  "pacienteId": 1,
  "profissionalId": 1,
  "data": "2030-01-07",
  "horario": "10:00",
  "duracaoMinutos": 30,
  "motivo": "Avaliação de rotina"
}
```

Modalidades: ROTINA, ESPECIALIZADA, EMERGENCIA. Os seis estados da consulta são
AGENDADA, CONFIRMADA, EM_ATENDIMENTO, CONCLUIDA, CANCELADA e NAO_COMPARECEU.
Datas passadas, durações fora de 1–1440 minutos e campos incompatíveis com a
modalidade retornam 400. Disponibilidade e conflito de agenda retornam 409;
especialidade incompatível retorna 422. O conflito vale para o profissional e
também para o paciente: o mesmo paciente não pode ter dois atendimentos
sobrepostos, mesmo com profissionais diferentes.

### Emergências e fila

```json
{
  "modalidade": "EMERGENCIA",
  "pacienteId": 1,
  "profissionalId": 1,
  "motivo": "Avaliação imediata",
  "prioridade": "ALTA"
}
```

A prioridade é obrigatória: BAIXA, MODERADA, ALTA ou CRITICA. A chegada vem do
relógio do servidor. Não envie data, horário, duração, especialidade, status ou
chegada. Campos desconhecidos e enums numéricos são rejeitados com 400.

- `GET /consultas?modalidade=EMERGENCIA&status=AGUARDANDO`
- `GET /consultas?modalidade=EMERGENCIA&status=EM_ATENDIMENTO`
- `GET /consultas?modalidade=EMERGENCIA&status=CONCLUIDA`

A ordenação é por prioridade decrescente, chegada crescente e ID crescente.
A resposta inclui `prioridade`, `chegada`, `iniciadoEm` e `concluidoEm`.
A emergência já tem presença confirmada ao chegar, representada como AGUARDANDO
na API; inicie diretamente com PATCH /consultas/{id}/inicio. Não há confirmação
manual nem não comparecimento. Conclusão e cancelamento usam as mesmas rotas das
consultas. `AGUARDANDO` exige modalidade EMERGENCIA no filtro.

### Executar sem os cadastros da Trilha A

`mvn spring-boot:run -Dspring-boot.run.profiles=demo`

O perfil `demo` fornece paciente 1 e cardiologista 1 fictícios, disponível todos
os dias das 08:00 às 18:00. Use uma data futura no exemplo. Fora desse perfil, os módulos de cadastro reais fornecem os pacientes e
profissionais; o erro 503 `CADASTRO_INDISPONIVEL` só é usado se a integração de
cadastro de profissionais estiver ausente.

As consultas ficam gravadas na tabela `consulta` do H2 e são restauradas ao
reiniciar. As telas do grupo "Operação (API)" do front-end consomem esta API.

## Internações

| Método | Rota | Resposta |
|---|---|---|
| `POST` | `/internacoes` | `201` · `409` quarto bloqueado (`QUARTO_INDISPONIVEL`), sem vagas (`QUARTO_SEM_VAGAS`) ou paciente já internado (`PACIENTE_JA_INTERNADO`) |
| `GET` | `/internacoes/{id}` | `200` · `404` |
| `GET` | `/internacoes/historico?pacienteId=` | `200` · entrada, saída e quarto de cada internação |
| `GET` | `/internacoes?status=ATIVA&quartoId=` | `200` paginado |
| `PATCH` | `/internacoes/{id}/alta` | `200` · `422` data de alta inválida |
| `PATCH` | `/internacoes/{id}/transferencia` | `200` · `409` |

## Quartos

| Método | Rota | Resposta |
|---|---|---|
| `POST` | `/quartos` | `201` · `409` número duplicado |
| `GET` | `/quartos/{id}` | `200` · `404` |
| `GET` | `/quartos/disponiveis?tipo=&andar=` | `200` · quartos com vaga, do mais livre para o menos livre |
| `GET` | `/quartos?situacao=&andar=&tipo=` | `200` paginado |
| `GET` | `/quartos/{id}/ocupacao` | `200` — ocupação atual e vagas |
| `PATCH` | `/quartos/{id}/situacao` | `200` · `409` se há paciente e tenta interditar |

O `tipo` do quarto é classificatório e não altera as regras de capacidade
(decisão registrada no ADR 0008). A resposta de quarto inclui ocupação, vagas e
situação calculadas a partir de internações ativas e bloqueios administrativos;
`situacao` não é um campo de entrada editável.

## Procedimentos cirúrgicos

| Método | Rota | Resposta |
|---|---|---|
| `POST` | `/procedimentos-cirurgicos` | `201` · `422` se o responsável não for cirurgião ativo · `409` se cirurgião, paciente ou sala estiverem ocupados no período |
| `GET` | `/procedimentos-cirurgicos?cirurgiaoId=` | `200` |
| `GET` | `/procedimentos-cirurgicos/{id}` | `200` · `404` |
| `GET` | `/profissionais/{id}/procedimentos-cirurgicos` | `200` · procedimentos do cirurgião |
| `PATCH` | `/procedimentos-cirurgicos/{id}/inicio` | `200` |
| `PATCH` | `/procedimentos-cirurgicos/{id}/conclusao` | `200` · recebe `dataHoraConclusao`; `422` se não foi iniciado |
| `PATCH` | `/procedimentos-cirurgicos/{id}/cancelamento` | `200` · `422` se já concluído/cancelado |

O cadastro exige `salaCirurgica` e aceita `duracaoMinutos` (1 a 1440, padrão
60). O período reservado vai do início previsto (ou efetivo) até o fim calculado
pela duração.

```json
{
  "pacienteId": 3,
  "cirurgiaoId": 4,
  "descricao": "Apendicectomia",
  "tipoCirurgia": "Eletiva",
  "salaCirurgica": "SC-01",
  "duracaoMinutos": 90,
  "dataHoraPrevista": "2030-01-07T14:00:00"
}
```

O procedimento conserva as observações pré e pós-operatórias separadas. A data
efetiva registra o início e fica nula até que ele ocorra; `dataHoraConclusao`
registra o término efetivo. O estado só pode seguir
`AGENDADO → EM_ANDAMENTO → CONCLUIDO`; pode ser cancelado enquanto agendado ou
em andamento.

## Atendimentos, filtros e histórico (Sprint 3)

| Método | Rota | Resposta |
|---|---|---|
| `GET` | `/atendimentos?pacienteId=&profissionalId=&situacao=&modalidade=&de=&ate=` | `200` · consultas, emergências, cirurgias e internações num formato só |
| `GET` | `/pacientes/{id}/historico?de=&ate=` | `200` · `404` · atendimentos do paciente, do mais recente ao mais antigo |

`modalidade` aceita `ROTINA`, `ESPECIALIZADA`, `EMERGENCIA`, `CIRURGIA` e
`INTERNACAO`. `situacao` aceita o status de cada tipo (`AGENDADA`, `CONCLUIDA`,
`AGENDADO`, `EM_ANDAMENTO`, `ATIVA`, `ALTA_CONCEDIDA`...). Filtros vazios não
restringem. Cada item traz `id`, `modalidade`, `situacao`, paciente,
profissional, `inicio`, `fim` (nulo em internação ativa) e `localReservado`.

## Indicadores gerenciais (Sprint 3)

Todos aceitam `inicio` e `fim` opcionais (ISO-8601); `fim` antes de `inicio`
retorna 400.

| Método | Rota | Resposta |
|---|---|---|
| `GET` | `/indicadores?inicio=&fim=` | `200` · painel com os quatro indicadores |
| `GET` | `/indicadores/consultas-realizadas?inicio=&fim=` | `200` · `{ inicio, fim, quantidade }` de consultas concluídas |
| `GET` | `/indicadores/atendimentos-por-modalidade?inicio=&fim=` | `200` · `{ "ROTINA": 2, "CIRURGIA": 1, ... }` |
| `GET` | `/indicadores/ocupacao-quartos` | `200` · `total`, `disponiveis`, `ocupados`, `bloqueados`, `leitosLivres`, `leitosOcupados`, `porSituacao` |
| `GET` | `/indicadores/atendimentos-por-profissional?inicio=&fim=` | `200` · lista `{ profissionalId, profissionalNome, quantidade }` em ordem decrescente |

## Registros clínicos (previstos)

| Método | Rota | Resposta |
|---|---|---|
| `POST` | `/atendimentos/{id}/registros` | `201` · `404` |
| `GET` | `/atendimentos/{id}/registros` | `200` |

## Formato de erro

Toda falha devolve o mesmo corpo, montado por `GlobalExceptionHandler`:

```json
{
  "timestamp": "2026-03-10T14:22:05",
  "status": 409,
  "codigo": "QUARTO_SEM_VAGAS",
  "mensagem": "O quarto 302 não possui vagas: a capacidade máxima de 2 pacientes já foi atingida",
  "caminho": "/api/v1/internacoes",
  "detalhes": ["Consulte GET /quartos/disponiveis para escolher um quarto com vaga"]
}
```

| Código HTTP | Quando |
|---|---|
| `400` | Campo obrigatório ausente, formato inválido |
| `404` | Recurso não encontrado |
| `409` | Violação de regra de negócio: `ATENDIMENTO_INDISPONIVEL`, `QUARTO_SEM_VAGAS`, `QUARTO_INDISPONIVEL`, `PACIENTE_JA_INTERNADO`, `TRANSICAO_INVALIDA` |
| `422` | `PROFISSIONAL_INCOMPATIVEL` (especialidade divergente ou profissional sem habilitação cirúrgica) e `ALTA_INVALIDA` |

### Exceções personalizadas da Sprint 3

| Exceção | HTTP | Código | Quando |
|---|---|---|---|
| `AtendimentoIndisponivelException` | 409 | `ATENDIMENTO_INDISPONIVEL` | Profissional, paciente ou sala cirúrgica já ocupados no período |
| `ProfissionalIncompativelException` | 422 | `PROFISSIONAL_INCOMPATIVEL` | Especialidade diferente da área do profissional; procedimento sem cirurgião ativo |
| `QuartoSemVagasException` | 409 | `QUARTO_SEM_VAGAS` | Internação em quarto que atingiu a capacidade máxima |

As três têm tratamento próprio no `GlobalExceptionHandler`, que acrescenta em
`detalhes` uma orientação de como resolver.
| `500` | Falha não prevista — nunca deve vazar detalhe interno |
