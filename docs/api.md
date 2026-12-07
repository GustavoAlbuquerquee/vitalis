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
| `GET` | `/pacientes/{id}` | `200` · `404` · também devolve pacientes desativados |
| `GET` | `/pacientes/cpf/{cpf}` | `200` · `404` · busca pelo CPF, com ou sem máscara |
| `GET` | `/pacientes?nome=&cpf=&ativo=&pagina=&tamanho=` | `200` paginado · `ativo=false` lista os desativados · `400` se `ativo` tiver valor inválido |
| `PUT` | `/pacientes/{id}` | `200` · `404` |
| `DELETE` | `/pacientes/{id}` | `204` · `404` · `409` se há internação ativa (`PACIENTE_COM_INTERNACAO_ATIVA`) · desativação lógica |
| `PATCH` | `/pacientes/{id}/reativacao` | `200` com o paciente reativado · `404` |
| `GET` | `/pacientes/{id}/historico` | `200` · `404` |

### Resposta de paciente

Todas as rotas acima devolvem o paciente no mesmo formato. O campo `endereco`
continua sendo o texto formatado de sempre (logradouro, número e complemento,
seguidos de bairro e cidade/UF, sem o CEP). O campo `enderecoCompleto`, novo,
traz o mesmo endereço em partes, com o CEP, no formato aceito pelo `POST` e pelo
`PUT`. Quem edita um paciente pode reenviar esse objeto como `endereco` sem
digitar nada de novo.

Trecho da resposta, sem o texto de `endereco`:

```json
{
  "id": 1,
  "nome": "Maria Silva",
  "cpf": "529.982.247-25",
  "dataNascimento": "1994-03-14",
  "idade": 32,
  "telefone": "31999990000",
  "email": "maria@exemplo.com",
  "enderecoCompleto": {
    "logradouro": "Rua das Acácias",
    "numero": "120",
    "complemento": "Apto 201",
    "bairro": "Vila Nova",
    "cidade": "Belo Horizonte",
    "uf": "MG",
    "cep": "30110-000"
  },
  "ativo": true
}
```

`enderecoCompleto` é `null` apenas em cadastros sem endereço. O CEP volta com
hífen; o `POST` e o `PUT` aceitam com ou sem.

### Listagem

`GET /pacientes` devolve uma página com `conteudo`, `pagina`, `tamanho`,
`totalDeItens` e `totalDePaginas`, ordenada pelo nome.

| Parâmetro | Padrão | Efeito |
|---|---|---|
| `nome` | vazio | Trecho do nome, sem diferenciar acento nem caixa |
| `cpf` | vazio | Trecho do CPF, com ou sem máscara |
| `ativo` | `true` | `true` lista os ativos; `false` lista só os desativados |
| `pagina` | `0` | Página pedida, a partir de zero |
| `tamanho` | `20` | Itens por página, até 100 |

Assim como `GET /quartos?situacao=DESATIVADO`, o filtro devolve só o grupo
pedido: `?ativo=false` não mistura ativos e desativados.

### Busca por CPF

`GET /pacientes/cpf/52998224725` (ou `/pacientes/cpf/529.982.247-25`) devolve o
paciente dono do CPF, ativo ou desativado. CPF sem cadastro devolve `404`
`RECURSO_NAO_ENCONTRADO`.

### Desativação e reativação

`DELETE /pacientes/{id}` responde `204` sem corpo e marca o paciente com
`ativo: false`. Nada é apagado: ele continua em `GET /pacientes/{id}`, na busca
por CPF, em `GET /pacientes?ativo=false` e no histórico, e o CPF continua
reservado. Paciente com internação `ATIVA` não é desativado (RN22): a resposta é
`409`, e a alta ou o cancelamento da internação vêm antes. Uma transferência não
basta, porque o paciente continua internado no quarto novo.

```json
{
  "timestamp": "2026-12-07T10:15:00",
  "status": 409,
  "codigo": "PACIENTE_COM_INTERNACAO_ATIVA",
  "mensagem": "O paciente Maria Silva possui internação ativa e não pode ser desativado",
  "caminho": "/api/v1/pacientes/1",
  "detalhes": ["Registre a alta ou o cancelamento da internação ativa antes de desativar o paciente"]
}
```

`PATCH /pacientes/{id}/reativacao` não recebe corpo, devolve `200` com o
paciente já com `ativo: true` e o recoloca nas listagens e nos agendamentos.
Reativar um paciente que já está ativo não muda nada e também responde `200`.
Id inexistente devolve `404`.

## Profissionais

| Método | Rota | Resposta |
|---|---|---|
| `POST` | `/profissionais` | `201` · `409` se registro duplicado |
| `GET` | `/profissionais/{id}` | `200` · `404` |
| `GET` | `/profissionais?especialidade=&tipo=` | `200` · lista (array JSON, sem paginação) |
| `GET` | `/profissionais/disponiveis?especialidade=&inicio=&fim=` | `200` · profissionais disponíveis na área e no período · `400` período ausente ou inválido |
| `PUT` | `/profissionais/{id}` | `200` · `404` |
| `DELETE` | `/profissionais/{id}` | `204` · `404` · desativação lógica |
| `POST` | `/profissionais/{id}/disponibilidades` | `201` · `409` se sobrepõe janela existente |
| `POST` | `/profissionais/{id}/encaminhamentos` | `201` · clínico geral encaminha paciente · `404` profissional ou paciente inexistente · `400` se o profissional não é clínico geral |
| `GET` | `/profissionais/{id}/encaminhamentos` | `200` |
| `GET` | `/profissionais/{id}/agenda?data=` | `200` · janelas disponíveis na data |

`POST /profissionais` recebe `tipo` como `CLINICO_GERAL`, `ESPECIALISTA` ou
`CIRURGIAO`. Especialistas informam `especialidade`; cirurgiões informam
`areaCirurgica`. O registro é único independentemente de pontuação ou caixa.
As janelas usam `diaSemana`, `horaInicio` e `horaFim`, e intervalos sobrepostos
no mesmo dia são recusados. A agenda retorna essas janelas para a data
solicitada; consultas e procedimentos agendados também verificam conflitos de
horário. Internações mantêm referências tipadas ao paciente e ao profissional.

### Profissionais disponíveis por área

`GET /profissionais/disponiveis?especialidade=CARDIOLOGIA&inicio=2030-01-07T09:00:00&fim=2030-01-07T09:30:00`

| Parâmetro | Obrigatório | Formato | Efeito |
|---|---|---|---|
| `especialidade` | não | `CLINICA_GERAL`, `CARDIOLOGIA`, `PEDIATRIA`, `ORTOPEDIA`, `GINECOLOGIA`, `NEUROLOGIA`, `ENFERMAGEM`, `FISIOTERAPIA` | Área de atuação. `CLINICA_GERAL` devolve clínicos gerais; as demais, especialistas da área. Sem o parâmetro, todas as categorias, inclusive cirurgiões |
| `inicio` | sim | data e hora ISO-8601 (`2030-01-07T09:00:00`) | Início do período desejado |
| `fim` | sim | data e hora ISO-8601 | Fim do período, exclusivo; precisa ser depois de `inicio` |

Um profissional entra na resposta quando atende aos quatro critérios ao mesmo
tempo: está ativo, atua na área pedida, tem uma janela de disponibilidade que
contém o período inteiro (no mesmo dia) e não tem, sobrepondo o período,
consulta (exceto cancelada ou com falta) nem procedimento cirúrgico agendado ou
em andamento. Emergências e internações não ocupam a agenda.

A resposta é uma lista ordenada pelo nome, no mesmo formato de
`GET /profissionais/{id}`. Lista vazia significa que ninguém está livre.

| Situação | Resposta |
|---|---|
| Consulta válida | `200` com a lista (pode ser vazia) |
| `inicio` ou `fim` ausente, data mal formatada ou especialidade desconhecida | `400` `DADOS_INVALIDOS` |
| `fim` igual ou anterior a `inicio` | `400` `DADOS_INVALIDOS` |

### Desativação de profissional

`DELETE /profissionais/{id}` responde `204` sem corpo e marca o profissional com
`ativo: false`. Nada é apagado: ele continua em `GET /profissionais/{id}` e em
`GET /profissionais`, com disponibilidades, encaminhamentos e atendimentos
anteriores. A partir daí não recebe consultas novas (`409`,
`PARTICIPANTE_INATIVO`) nem procedimentos (`422`, `PROFISSIONAL_INCOMPATIVEL`) e
não aparece em `/profissionais/disponiveis`. Um `PUT /profissionais/{id}` com
`"ativo": true` o reativa e um com `"ativo": false` o desativa. Sem o campo
`ativo` (ou com `"ativo": null`), o `PUT` mantém a situação atual: editar o
cadastro de um profissional desativado não o reativa. No `POST`, o campo ausente
cadastra o profissional como ativo. Id inexistente devolve `404`.

### Encaminhamento

`POST /profissionais/{id}/encaminhamentos` recebe
`{"pacienteId": 1, "especialidade": "CARDIOLOGIA", "motivo": "Sopro cardíaco"}`.
O paciente precisa estar cadastrado: caso contrário a resposta é `404`
`RECURSO_NAO_ENCONTRADO`, sem registrar o encaminhamento.

## Consultas — implementado na Sprint 2

Base: `/api/v1`. A listagem de consultas retorna um array (a paginação geral
continua prevista para integração futura).

| Método | Rota | Resposta |
|---|---|---|
| POST | /consultas | 201 + Location; 400 formato; 404 cadastro inexistente; 409 horário ocupado ou emergência já aberta para o paciente (`ATENDIMENTO_INDISPONIVEL`) ou fora da disponibilidade; 422 especialidade incompatível (`PROFISSIONAL_INCOMPATIVEL`) |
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

O paciente só pode ter uma emergência aberta por vez. Se ele já tem uma
emergência `AGUARDANDO` ou `EM_ATENDIMENTO`, a nova é recusada com `409`
`ATENDIMENTO_INDISPONIVEL`, a mensagem "O paciente já possui uma emergência
aguardando ou em atendimento" e, em `detalhes`, "Conclua ou cancele a emergência
aberta do paciente antes de registrar outra". Depois que a anterior é concluída
ou cancelada, uma nova emergência é aceita.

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
| `GET` | `/internacoes?status=ATIVA&quartoId=&pacienteId=` | `200` · lista (array JSON, sem paginação), da entrada mais recente para a mais antiga · `fim` nulo nas internações ativas |
| `PATCH` | `/internacoes/{id}/alta` | `200` · `422` data de alta inválida · `409` se a internação não está ativa |
| `PATCH` | `/internacoes/{id}/transferencia` | `200` · `409` |
| `PATCH` | `/internacoes/{id}/cancelamento` | `200` · `409` se a internação não está ativa (`TRANSICAO_INVALIDA`) · `404` |

Cada internação traz `inicio` (igual a `dataEntrada`) e `fim` (igual a
`dataEfetivaAlta`). Enquanto a internação está `ATIVA`, `fim` e
`dataEfetivaAlta` são `null`; a alta, a transferência e o cancelamento
preenchem os dois. Internamente a internação ativa continua ocupando um
período em aberto, então o cálculo de conflitos não muda.

### Cancelamento de internação

`PATCH /internacoes/{id}/cancelamento` não recebe corpo. Serve para desfazer
uma internação registrada por engano: a internação `ATIVA` passa a `CANCELADA`,
o leito é liberado na hora (o quarto volta a aparecer em
`GET /quartos/disponiveis`) e o paciente pode ser internado de novo. O registro
não é apagado e continua em `GET /internacoes?status=CANCELADA` e em
`GET /internacoes/historico`.

A resposta `200` traz a internação no mesmo formato de `GET /internacoes/{id}`,
com `status: "CANCELADA"` e `dataEfetivaAlta` preenchida com o momento do
cancelamento (ou com a própria `dataEntrada`, se a entrada ainda estava no
futuro). Internação com alta, transferida ou já cancelada devolve `409`
`TRANSICAO_INVALIDA`; id inexistente devolve `404`.

## Quartos

| Método | Rota | Resposta |
|---|---|---|
| `POST` | `/quartos` | `201` · `409` número duplicado · `422` capacidade fora da faixa do tipo (`TIPO_QUARTO_INCOMPATIVEL`) |
| `GET` | `/quartos/{id}` | `200` · `404` · também devolve quartos desativados |
| `GET` | `/quartos/disponiveis?tipo=&andar=` | `200` · quartos com vaga, do mais livre para o menos livre |
| `GET` | `/quartos?situacao=&andar=&tipo=` | `200` · lista (array JSON, sem paginação) dos quartos ativos, ordenada pelo número |
| `GET` | `/quartos/{id}/ocupacao` | `200` · ocupação atual e vagas |
| `PUT` | `/quartos/{id}` | `200` · `400` · `404` · `409` número duplicado ou quarto com internação ativa (`QUARTO_OCUPADO`) · `422` (`TIPO_QUARTO_INCOMPATIVEL`) |
| `DELETE` | `/quartos/{id}` | `204` · `404` · `409` se há internação ativa (`QUARTO_OCUPADO`) · desativação lógica |
| `PATCH` | `/quartos/{id}/situacao` | `200` · `409` se há paciente e tenta interditar |

A resposta de quarto inclui ocupação, vagas e situação calculadas a partir de
internações ativas, bloqueios administrativos e da desativação; `situacao` não
é um campo de entrada editável. O campo `ativo` (booleano) indica se o quarto
foi desativado.

### Regras por tipo de quarto

Cada tipo admite uma faixa de leitos (`capacidadeMaxima`), validada no `POST` e
no `PUT` ([ADR 0010](decisoes/0010-regras-de-capacidade-por-tipo-de-quarto.md)):

| Tipo | Leitos aceitos |
|---|---|
| `ENFERMARIA` | de 2 a 6 |
| `APARTAMENTO` | 1 ou 2 |
| `UTI` | 1 |
| `ISOLAMENTO` | 1 |

Fora da faixa, a resposta é `422`:

```json
{
  "timestamp": "2026-12-07T10:15:00",
  "status": 422,
  "codigo": "TIPO_QUARTO_INCOMPATIVEL",
  "mensagem": "O quarto do tipo UTI admite 1 leito, mas a capacidade informada foi 2",
  "caminho": "/api/v1/quartos",
  "detalhes": ["Ajuste a capacidade ao limite do tipo UTI ou escolha outro tipo de quarto"]
}
```

Quartos gravados antes dessa regra continuam sendo carregados e podem receber
internações; só precisam ser enquadrados na faixa quando forem editados.

### Edição de quarto

`PUT /quartos/{id}` recebe o mesmo corpo do cadastro e substitui número, andar,
capacidade e tipo:

```json
{ "numero": "305", "andar": 3, "capacidadeMaxima": 1, "tipo": "UTI" }
```

Responde `200` com o quarto atualizado. O número continua único (`409`
`NUMERO_QUARTO_DUPLICADO`), a capacidade precisa caber no tipo (`422`) e o
quarto não pode ter internação ativa (`409` `QUARTO_OCUPADO`): registre a alta,
a transferência ou o cancelamento antes. Campos ausentes ou capacidade menor que
1 devolvem `400`.

### Desativação de quarto

`DELETE /quartos/{id}` responde `204` sem corpo. O quarto não é apagado, porque
o histórico de internações aponta para ele: passa a ter `ativo: false`,
`situacao: "DESATIVADO"` e `vagasDisponiveis: 0`, sai de `GET /quartos`, de
`GET /quartos/disponiveis` e dos indicadores de ocupação, e recusa internação ou
transferência (`409` `QUARTO_INDISPONIVEL`). Continua acessível em
`GET /quartos/{id}` e pode ser listado com `GET /quartos?situacao=DESATIVADO`.
Quarto com internação ativa devolve `409` `QUARTO_OCUPADO`. O número de um
quarto desativado continua reservado.

## Procedimentos cirúrgicos

| Método | Rota | Resposta |
|---|---|---|
| `POST` | `/procedimentos-cirurgicos` | `201` · `422` se o responsável não for cirurgião ativo · `409` se cirurgião, paciente ou sala estiverem ocupados no período |
| `GET` | `/procedimentos-cirurgicos?cirurgiaoId=` | `200` |
| `GET` | `/procedimentos-cirurgicos/{id}` | `200` · `404` |
| `GET` | `/profissionais/{id}/procedimentos-cirurgicos` | `200` · procedimentos do cirurgião |
| `PATCH` | `/procedimentos-cirurgicos/{id}/inicio` | `200` · `409` se não está agendado (`TRANSICAO_INVALIDA`) ou se cirurgião, paciente ou sala estão ocupados (`ATENDIMENTO_INDISPONIVEL`) |
| `PATCH` | `/procedimentos-cirurgicos/{id}/conclusao` | `200` · recebe `dataHoraConclusao`; `409` se não foi iniciado (`TRANSICAO_INVALIDA`); `400` se a conclusão antecede o início |
| `PATCH` | `/procedimentos-cirurgicos/{id}/cancelamento` | `200` · `409` se já concluído ou cancelado (`TRANSICAO_INVALIDA`) |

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
em andamento. A tabela de transições mora em `StatusProcedimento`, que
implementa `EstadoTransicionavel` como `StatusConsulta`.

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
| `409` | Violação de regra de negócio: `ATENDIMENTO_INDISPONIVEL`, `QUARTO_SEM_VAGAS`, `QUARTO_INDISPONIVEL`, `QUARTO_OCUPADO`, `NUMERO_QUARTO_DUPLICADO`, `PACIENTE_JA_INTERNADO`, `PACIENTE_COM_INTERNACAO_ATIVA`, `TRANSICAO_INVALIDA` |
| `422` | `PROFISSIONAL_INCOMPATIVEL` (especialidade divergente ou profissional sem habilitação cirúrgica), `TIPO_QUARTO_INCOMPATIVEL` e `ALTA_INVALIDA` |
| `500` | Falha não prevista; nunca deve vazar detalhe interno |

### Exceções personalizadas da Sprint 3

| Exceção | HTTP | Código | Quando |
|---|---|---|---|
| `AtendimentoIndisponivelException` | 409 | `ATENDIMENTO_INDISPONIVEL` | Profissional, paciente ou sala cirúrgica já ocupados no período |
| `ProfissionalIncompativelException` | 422 | `PROFISSIONAL_INCOMPATIVEL` | Especialidade diferente da área do profissional; procedimento sem cirurgião ativo |
| `QuartoSemVagasException` | 409 | `QUARTO_SEM_VAGAS` | Internação em quarto que atingiu a capacidade máxima |

As três têm tratamento próprio no `GlobalExceptionHandler`, que acrescenta em
`detalhes` uma orientação de como resolver. No caso de
`ATENDIMENTO_INDISPONIVEL`, a orientação depende do motivo da recusa:

| Situação | `detalhes` |
|---|---|
| Profissional já ocupado no período | "Escolha outro horário ou outro profissional livre neste período" |
| Paciente já ocupado no período | "Escolha um horário em que o paciente não tenha outra consulta ou cirurgia marcada" |
| Sala cirúrgica já reservada | "Escolha outra sala cirúrgica ou outro horário para o procedimento" |
| Emergência já aberta para o paciente | "Conclua ou cancele a emergência aberta do paciente antes de registrar outra" |

### Exceções adicionadas depois da entrega

| Exceção | HTTP | Código | Quando |
|---|---|---|---|
| `TipoQuartoIncompativelException` | 422 | `TIPO_QUARTO_INCOMPATIVEL` | Capacidade fora da faixa do tipo no cadastro ou na edição do quarto |
| `QuartoOcupadoException` | 409 | `QUARTO_OCUPADO` | Edição ou desativação de quarto com internação ativa |
| `PacienteComInternacaoAtivaException` | 409 | `PACIENTE_COM_INTERNACAO_ATIVA` | Desativação de paciente com internação ativa (RN22) |

`TipoQuartoIncompativelException` e `PacienteComInternacaoAtivaException` têm
tratamento próprio no `GlobalExceptionHandler`; `QuartoOcupadoException` já
carrega a orientação em `detalhes`. Todas usam o mesmo formato de erro.
