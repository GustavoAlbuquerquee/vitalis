# Vitalis: Diagrama de Classes

**PUC Minas · Engenharia de Software · Programação Modular**

Modelo de classes do Vitalis conferido com o código em [`modulos/`](../modulos).
Cada diagrama tem o fonte em [`diagramas/`](diagramas), e a versão renderizada,
com zoom e download em `.svg`, fica em
[`diagramas/diagrama-classes.html`](diagramas/diagrama-classes.html).

**Versões entregues:**
[Sprint 1](https://github.com/GustavoAlbuquerquee/vitalis/blob/sprint-1/docs/diagrama-de-classes.md) ·
[Sprint 2](https://github.com/GustavoAlbuquerquee/vitalis/blob/sprint-2/docs/diagrama-de-classes.md) ·
[Sprint 3](https://github.com/GustavoAlbuquerquee/vitalis/blob/sprint-3/docs/diagrama-de-classes.md)

- [O que mudou desde a Sprint 1](#o-que-mudou-desde-a-sprint-1)
- [O que mudou na Sprint 3 e nas correções](#o-que-mudou-na-sprint-3-e-nas-correções)
- [Como ler os diagramas](#como-ler-os-diagramas)
- [1. Modelo de domínio](#1-modelo-de-domínio)
- [2. Arquitetura em camadas](#2-arquitetura-em-camadas)
- [3. Hierarquia de exceções](#3-hierarquia-de-exceções)
- [4. Máquinas de estado](#4-máquinas-de-estado)
- [5. Persistência](#5-persistência)
- [6. Decisões de modelagem](#6-decisões-de-modelagem)
- [7. Rastreabilidade](#7-rastreabilidade)
- [Arquivos](#arquivos)

---

## O que mudou desde a Sprint 1

| Sprint 1 | Hoje |
|---|---|
| `ProfissionalSaude` concreta, com um campo `especialidade` | `ProfissionalSaude` **abstrata**, com `ClinicoGeral`, `Especialista` (dono da `especialidade`) e `Cirurgiao` |
| `Atendimento` com `Paciente` e `ProfissionalSaude` fixos | `Atendimento<P extends Pessoa, R extends Pessoa>` no módulo `comum`, que assim não depende de pacientes nem de profissionais |
| `Atendimento` com `Consulta` e `Internacao` | `Atendimento` com `Consulta` (abstrata), `ProcedimentoCirurgico` e `Internacao` |
| `Consulta` concreta, com `data`, `horario` e `duracaoMinutos` | `Consulta` abstrata; `ConsultaAgendada` (abstrata) guarda `inicio` e `duracaoMinutos` e tem `ConsultaRotina` e `ConsultaEspecializada`; `AtendimentoEmergencia` herda direto de `Consulta` |
| `StatusConsulta` com 4 valores, sem regra de transição | 6 estados; `StatusConsulta.permite()` define as transições e `Transicoes.validar()` as aplica |
| `Paciente` com listas de consultas e internações e `estaInternado()` | `Paciente` sem listas: cada atendimento aponta para o paciente |
| `Internacao` guarda o objeto `Quarto` e tem `transferirPara(Quarto)` | `Internacao` guarda `quartoId`; a transferência encerra a internação (`registrarTransferencia`) e abre outra no quarto de destino |
| `Quarto.situacao` gravada e `atualizarSituacao()` | situação calculada em `getSituacao()` a partir de `ativo`, `bloqueio` e ocupação |
| `HistoricoMedico`, `RegistroClinico` e `TipoRegistro` no domínio | removidos; o histórico é montado pelo `HistoricoService` a partir da agenda ([ADR 0004](decisoes/0004-historico-derivado.md)) |
| `ProfissionalSaude.possuiConflito()` e `AgendaValidator` | `Atendimento.conflitaCom(outro, recurso)` e `AgendaService`, que reúne as `FonteAgenda` |
| `CrudService<T, ID, REQ, RES>` e um `*ServiceImpl` por recurso | serviços concretos; interfaces só nas fronteiras entre módulos (`PacienteAtendimentoService`, `ProfissionalService`, `FonteAgenda`) |
| `JpaRepository` direto sobre as entidades | entidades JPA próprias (`*Registro`) atrás de `Armazem<R>` ([ADR 0009](decisoes/0009-persistencia-h2-com-registros.md)) |
| (não existiam) | `EstadoTransicionavel<E>`, `Encaminhamento`, `TipoProfissional`, `ModalidadeConsulta`, `SituacaoConsulta`, `PrioridadeEmergencia`, `StatusProcedimento` |

## O que mudou na Sprint 3 e nas correções

**Sprint 3**

- `AgendaService` passou a aplicar a mesma comparação, `conflitaCom(outro, recurso)`,
  a três recursos: profissional (RN3), paciente (RN13) e sala cirúrgica (RN14).
  Para isso `ProcedimentoCirurgico` ganhou `salaCirurgica`, `duracaoMinutos` e
  `getLocalReservado()`.
- `ConsultaEspecializada.validarCompatibilidade()` (RN11) e a habilitação do
  cirurgião (RN12) lançam `ProfissionalIncompativelException` (422).
- `AtendimentoIndisponivelException` e `QuartoSemVagasException` substituíram
  `ConflitoDeHorarioException` e `CapacidadeExcedidaException`.
- Entraram os módulos `historico` (`HistoricoService`) e `indicadores`
  (`IndicadorService`), o utilitário `Filtros` e a persistência em H2 com
  `*Registro` e `Armazem<R>`.

**Correções posteriores à entrega**

- `TipoQuarto` declara a faixa de leitos e `validarCapacidade()` lança
  `TipoQuartoIncompativelException` (RN16, [ADR 0010](decisoes/0010-regras-de-capacidade-por-tipo-de-quarto.md)).
- `Quarto` ganhou `ativo`, `redefinir()` e `desativar()`; `SituacaoQuarto` ganhou
  `DESATIVADO`; quarto com internação ativa lança `QuartoOcupadoException` (RN17).
- `ConsultaService.EMERGENCIA_EM_ABERTO` limita a uma emergência aberta por paciente (RN18).
- `Internacao.cancelar(momento)` libera o leito e preserva o registro (RN19).
- `ProfissionalSaude.atuaNaArea()` e `ProfissionalDisponivelService` atendem a
  consulta de profissionais disponíveis; profissional inativo sai da agenda nova (RN20).
- O encaminhamento confere o paciente em `PacienteAtendimentoService` antes de gravar (RN21).
- `StatusProcedimento` passou a implementar `EstadoTransicionavel`, como `StatusConsulta`.
- `Consulta` ganhou `iniciar(LocalDateTime)`, `concluir(String, LocalDateTime)` e
  `getPesoPrioridade()`, sobrescritos em `AtendimentoEmergencia`; o `ConsultaService`
  deixou de testar o tipo com `instanceof`.

---

## Como ler os diagramas

| Notação | Significado |
|---|---|
| `+` `-` `#` | público, privado, protegido |
| `metodo()*` | método abstrato |
| `membro$` | membro estático |
| `List~Long~` | tipo genérico, `List<Long>` |
| `<\|--` | herança (o rótulo mostra os tipos fixados em `Atendimento`) |
| `<\|..` | realização de interface |
| `*--` | composição (a parte vive dentro do todo) |
| `o--` | agregação |
| `-->` | associação navegável, com multiplicidade nas pontas |
| `..>` | dependência; com o nome de um campo `...Id`, referência por identificador |

Ficam de fora: getters e setters, construtores, DTOs de entrada e saída, os
curingas `<?, ?>` de `Atendimento` e as classes de arranque e demonstração
(`VitalisApplication`, `DadosIniciais`, `DemoConsultaConfig`).

---

## 1. Modelo de domínio

Classes de `modulos/*/model`, mais `AgendaService` e `FonteAgenda` (`comum/service`),
que o modelo usa para validar a agenda.

```mermaid
%%{init: {"htmlLabels": false}}%%
classDiagram
    direction LR

    %% Modelo de domínio do Vitalis, conferido com o código de modulos/*/model
    %% e com AgendaService/FonteAgenda (modulos/comum/service).
    %% Omitidos: getters, setters, construtores e os curingas <?, ?> dos genéricos.

    %% ===================== comum: pessoas =====================
    class Pessoa {
        <<abstract>>
        -Long id
        -String nome
        -String telefone
        -String email
        -boolean ativo
        -LocalDateTime criadoEm
        +getIdentificacaoPrincipal()* String
        +getTipo()* String
        +desativar() void
        +reativar() void
    }

    class Endereco {
        <<value object>>
        -String logradouro
        -String numero
        -String complemento
        -String bairro
        -String cidade
        -UF uf
        -String cep
        +getEnderecoFormatado() String
    }

    class UF {
        <<enumeration>>
        AC, AL, AP, AM, BA, CE, DF
        ES, GO, MA, MT, MS, MG, PA
        PB, PR, PE, PI, RJ, RN, RS
        RO, RR, SC, SP, SE, TO
    }

    %% ===================== pacientes =====================
    class Paciente {
        -String cpf
        -LocalDate dataNascimento
        -Endereco endereco
        +getIdentificacaoPrincipal() String
        +getTipo() String
        +getIdade() int
        +temDataNascimentoValida() boolean
        +getCpfFormatado() String
    }

    %% ===================== profissionais =====================
    class ProfissionalSaude {
        <<abstract>>
        -String registroProfissional
        -List~Disponibilidade~ disponibilidades
        +adicionarDisponibilidade(Disponibilidade nova) void
        +estaDisponivelEm(LocalDateTime inicio, LocalDateTime fim) boolean
        +atuaNaArea(Especialidade area) boolean
        +getIdentificacaoPrincipal() String
    }

    class ClinicoGeral {
        +getTipo() String
        +atuaNaArea(Especialidade area) boolean
        +encaminhar(Long pacienteId, Especialidade especialidade, String motivo) Encaminhamento
    }

    class Especialista {
        -Especialidade especialidade
        +getTipo() String
        +atendeNaEspecialidade(Especialidade solicitada) boolean
        +atuaNaArea(Especialidade area) boolean
    }

    class Cirurgiao {
        -String areaCirurgica
        +getTipo() String
    }

    class Disponibilidade {
        -Long id
        -DiaSemana diaSemana
        -LocalTime horaInicio
        -LocalTime horaFim
        +sobrepoe(Disponibilidade outra) boolean
        +contem(LocalTime inicio, LocalTime fim) boolean
        +contem(LocalDateTime inicio, LocalDateTime fim) boolean
    }

    class Encaminhamento {
        -Long pacienteId
        -Long clinicoGeralId
        -Especialidade especialidade
        -String motivo
    }

    class TipoProfissional {
        <<enumeration>>
        CLINICO_GERAL
        ESPECIALISTA
        CIRURGIAO
    }

    class Especialidade {
        <<enumeration>>
        CLINICA_GERAL
        CARDIOLOGIA
        PEDIATRIA
        ORTOPEDIA
        GINECOLOGIA
        NEUROLOGIA
        ENFERMAGEM
        FISIOTERAPIA
    }

    class DiaSemana {
        <<enumeration>>
        SEGUNDA
        TERCA
        QUARTA
        QUINTA
        SEXTA
        SABADO
        DOMINGO
    }

    %% ===================== comum: atendimentos, agenda e estados =====================
    class Atendimento~P, R~ {
        <<abstract>>
        -Long id
        -P paciente
        -R profissional
        -LocalDateTime criadoEm
        -String observacoes
        +getInicio()* LocalDateTime
        +getFim()* LocalDateTime
        +validarCondicoes()* void
        +getModalidadeAtendimento()* String
        +getSituacaoAtendimento()* String
        +conflitaCom(Atendimento outro) boolean
        +conflitaCom(Atendimento outro, Function recurso) boolean
        +sobrepoe(Atendimento outro) boolean
        +sobrepoe(LocalDateTime inicio, LocalDateTime fim) boolean
        +ocupaAgenda() boolean
        +getLocalReservado() String
        #definirObservacoes(String observacoes) void
    }

    class AgendaService {
        <<Service>>
        -List~Restricao~ RESTRICOES$
        -List~FonteAgenda~ fontes
        +listarAtendimentos() List~Atendimento~
        +validarAusenciaDeConflito(Atendimento novo) void
        +validarAusenciaDeConflito(Atendimento novo, Atendimento atendimentoSubstituido) void
        +estaLivre(Function recurso, Object valor, LocalDateTime inicio, LocalDateTime fim) boolean
        +profissionalLivre(Long profissionalId, LocalDateTime inicio, LocalDateTime fim) boolean
    }

    class FonteAgenda {
        <<interface>>
        +listarAtendimentos() List~Atendimento~
    }

    class EstadoTransicionavel~E~ {
        <<interface>>
        +permite(E destino) boolean
    }

    class Transicoes {
        <<utility>>
        +validar(E atual, E destino)$ E
    }

    class Campos {
        <<utility>>
        +exigir(boolean condicao, String mensagem)$ void
        +texto(String valor, String campo)$ String
    }

    %% ===================== consultas =====================
    class Consulta {
        <<abstract>>
        -String motivo
        -StatusConsulta status
        +confirmar() void
        +iniciar() void
        +iniciar(LocalDateTime momento) void
        +concluir(String observacoes) void
        +concluir(String observacoes, LocalDateTime momento) void
        +cancelar() void
        +registrarNaoComparecimento() void
        +registrarObservacoes(String observacoes) void
        +getPesoPrioridade() int
        +ocupaAgenda() boolean
        +getModalidade()* ModalidadeConsulta
        +getModalidadeAtendimento() String
        +getSituacaoAtendimento() String
        #validarParticipantes() void
        -transicionar(StatusConsulta destino) void
    }

    class ConsultaAgendada {
        <<abstract>>
        -LocalDateTime inicio
        -int duracaoMinutos
        -AgendaService agenda
        #validarAgenda() void
        +getInicio() LocalDateTime
        +getFim() LocalDateTime
        +getData() LocalDate
        +getHorario() LocalTime
        +getDuracaoMinutos() int
    }

    class ConsultaRotina {
        +validarCondicoes() void
        +getModalidade() ModalidadeConsulta
    }

    class ConsultaEspecializada {
        -Especialidade especialidade
        +validarCondicoes() void
        +validarCompatibilidade() void
        +getModalidade() ModalidadeConsulta
    }

    class AtendimentoEmergencia {
        -PrioridadeEmergencia prioridade
        -LocalDateTime iniciadoEm
        -LocalDateTime concluidoEm
        +validarCondicoes() void
        +getInicio() LocalDateTime
        +getFim() LocalDateTime
        +ocupaAgenda() boolean
        +getModalidade() ModalidadeConsulta
        +getPesoPrioridade() int
        +getChegada() LocalDateTime
        +confirmar() void
        +registrarNaoComparecimento() void
        +iniciar(LocalDateTime momento) void
        +concluir(String observacoes, LocalDateTime momento) void
    }

    class ModalidadeConsulta {
        <<enumeration>>
        ROTINA
        ESPECIALIZADA
        EMERGENCIA
    }

    class StatusConsulta {
        <<enumeration>>
        AGENDADA
        CONFIRMADA
        EM_ATENDIMENTO
        CONCLUIDA
        CANCELADA
        NAO_COMPARECEU
        +permite(StatusConsulta destino) boolean
    }

    class SituacaoConsulta {
        <<enumeration>>
        AGENDADA
        CONFIRMADA
        EM_ATENDIMENTO
        CONCLUIDA
        CANCELADA
        NAO_COMPARECEU
        AGUARDANDO
        +de(Consulta consulta)$ SituacaoConsulta
    }

    class PrioridadeEmergencia {
        <<enumeration>>
        BAIXA [peso 1]
        MODERADA [peso 2]
        ALTA [peso 3]
        CRITICA [peso 4]
        -int peso
        +getPeso() int
    }

    %% ===================== procedimentos =====================
    class ProcedimentoCirurgico {
        +int DURACAO_PADRAO_MINUTOS$
        -String descricao
        -String tipoCirurgia
        -String observacoesPreOperatorias
        -String observacoesPosOperatorias
        -LocalDateTime dataHoraPrevista
        -LocalDateTime dataHoraEfetiva
        -LocalDateTime dataHoraConclusao
        -StatusProcedimento status
        -String salaCirurgica
        -int duracaoMinutos
        +validarCondicoes() void
        +getInicio() LocalDateTime
        +getFim() LocalDateTime
        +ocupaAgenda() boolean
        +getLocalReservado() String
        +iniciar(LocalDateTime dataHoraInicio) void
        +prepararInicio(LocalDateTime dataHoraInicio) ProcedimentoCirurgico
        +concluir(LocalDateTime dataHoraConclusao, String observacoesPosOperatorias) void
        +cancelar() void
        +getCirurgiao() Cirurgiao
        -exigirTransicao(StatusProcedimento destino, String mensagem) void
    }

    class StatusProcedimento {
        <<enumeration>>
        AGENDADO
        EM_ANDAMENTO
        CONCLUIDO
        CANCELADO
        +permite(StatusProcedimento destino) boolean
    }

    %% ===================== internações =====================
    class Internacao {
        -Long quartoId
        -LocalDateTime dataEntrada
        -LocalDate dataPrevistaAlta
        -LocalDateTime dataEfetivaAlta
        -String motivo
        -StatusInternacao status
        +validarCondicoes() void
        +getInicio() LocalDateTime
        +getFim() LocalDateTime
        +ocupaAgenda() boolean
        +registrarAlta(LocalDateTime dataEfetivaAlta) void
        +registrarTransferencia(LocalDateTime dataTransferencia) void
        +cancelar(LocalDateTime momento) void
    }

    class StatusInternacao {
        <<enumeration>>
        ATIVA
        ALTA_CONCEDIDA
        TRANSFERIDA
        CANCELADA
    }

    %% ===================== quartos =====================
    class Quarto {
        -Long id
        -String numero
        -int andar
        -int capacidadeMaxima
        -TipoQuarto tipo
        -SituacaoQuarto bloqueio
        -boolean ativo
        -Set~Long~ internacoesAtivas
        +getOcupacaoAtual() int
        +getVagasDisponiveis() int
        +getSituacao() SituacaoQuarto
        +estaDisponivel() boolean
        +ocupar(Long internacaoId) void
        +liberar(Long internacaoId) void
        +definirBloqueio(SituacaoQuarto novoBloqueio) void
        +redefinir(String numero, int andar, int capacidadeMaxima, TipoQuarto tipo) void
        +desativar() void
    }

    class TipoQuarto {
        <<enumeration>>
        ENFERMARIA [2..6 leitos]
        APARTAMENTO [1..2 leitos]
        UTI [1 leito]
        ISOLAMENTO [1 leito]
        -int capacidadeMinima
        -int capacidadeMaxima
        +admiteCapacidade(int capacidade) boolean
        +validarCapacidade(int capacidade) void
    }

    class SituacaoQuarto {
        <<enumeration>>
        DISPONIVEL
        OCUPADO
        MANUTENCAO
        INTERDITADO
        DESATIVADO
    }

    %% ===================== herança =====================
    Pessoa <|-- Paciente
    Pessoa <|-- ProfissionalSaude
    ProfissionalSaude <|-- ClinicoGeral
    ProfissionalSaude <|-- Especialista
    ProfissionalSaude <|-- Cirurgiao
    Atendimento <|-- Consulta : P = Paciente, R = ProfissionalSaude
    Atendimento <|-- ProcedimentoCirurgico : P = Paciente, R = Cirurgiao
    Atendimento <|-- Internacao : P = Paciente, R = ProfissionalSaude
    Consulta <|-- ConsultaAgendada
    ConsultaAgendada <|-- ConsultaRotina
    ConsultaAgendada <|-- ConsultaEspecializada
    Consulta <|-- AtendimentoEmergencia

    %% ===================== realização de interface =====================
    EstadoTransicionavel <|.. StatusConsulta
    EstadoTransicionavel <|.. StatusProcedimento

    %% ===================== associações, composição e agregação =====================
    Atendimento "0..*" --> "1" Pessoa : paciente
    Atendimento "0..*" --> "1" Pessoa : profissional
    Paciente "1" *-- "0..1" Endereco : endereco
    ProfissionalSaude "1" *-- "0..*" Disponibilidade : disponibilidades
    ConsultaAgendada "0..*" --> "1" AgendaService : agenda
    AgendaService "1" o-- "0..*" FonteAgenda : fontes

    %% ===================== referências por identificador =====================
    Encaminhamento "0..*" ..> "1" Paciente : pacienteId
    Internacao "0..*" ..> "1" Quarto : quartoId

    %% ===================== dependências =====================
    ClinicoGeral ..> Encaminhamento : cria
    FonteAgenda ..> Atendimento : fornece
    Consulta ..> Transicoes : transicionar()
    Transicoes ..> EstadoTransicionavel
    Atendimento ..> Campos : exigir()
    SituacaoConsulta ..> Consulta : de()
    ProfissionalSaude ..> TipoProfissional : getTipo()
    Endereco ..> UF
    Disponibilidade ..> DiaSemana
    Especialista ..> Especialidade
    Encaminhamento ..> Especialidade
    ConsultaEspecializada ..> Especialidade
    Consulta ..> StatusConsulta
    Consulta ..> ModalidadeConsulta
    AtendimentoEmergencia ..> PrioridadeEmergencia
    ProcedimentoCirurgico ..> StatusProcedimento
    Internacao ..> StatusInternacao
    Quarto ..> TipoQuarto
    Quarto ..> SituacaoQuarto
```

---

## 2. Arquitetura em camadas

Controller, serviço e repositório de cada módulo. As setas entre serviços de
módulos diferentes passam por interfaces de fronteira (`PacienteAtendimentoService`,
`ProfissionalService`, `FonteAgenda`), e a persistência está detalhada na
[seção 5](#5-persistência).

```mermaid
%%{init: {"htmlLabels": false}}%%
classDiagram
    direction TB

    %% Arquitetura em camadas: Controller -> Service -> Repository.
    %% Parâmetros aparecem só com o tipo, para caber. DTOs, getters e construtores omitidos.
    %% Persistência em H2 detalhada em 08-persistencia.mmd; exceções em 03-excecoes.mmd.

    %% ===================== controllers =====================
    class PacienteController {
        <<RestController>>
        -PacienteService service
        +criar(PacienteRequest, UriComponentsBuilder) ResponseEntity~PacienteResponse~
        +buscarPorId(Long) ResponseEntity~PacienteResponse~
        +buscarPorCpf(String) ResponseEntity~PacienteResponse~
        +listar(String, String, int, int) ResponseEntity~PaginaResponse~PacienteResponse~~
        +atualizar(Long, PacienteRequest) ResponseEntity~PacienteResponse~
        +desativar(Long) ResponseEntity~Void~
        +reativar(Long) ResponseEntity~PacienteResponse~
    }

    class ProfissionalController {
        <<RestController>>
        -ProfissionalCadastroService service
        -ProfissionalDisponivelService disponiveis
        +cadastrar(ProfissionalRequest, UriComponentsBuilder) ResponseEntity~ProfissionalSaude~
        +listarDisponiveis(Especialidade, LocalDateTime, LocalDateTime) List~ProfissionalSaude~
        +buscar(Long) ProfissionalSaude
        +listar(Especialidade, TipoProfissional) List~ProfissionalSaude~
        +atualizar(Long, ProfissionalRequest) ProfissionalSaude
        +desativar(Long) ResponseEntity~Void~
        +adicionarDisponibilidade(Long, DisponibilidadeRequest, UriComponentsBuilder) ResponseEntity~Disponibilidade~
        +encaminhar(Long, EncaminhamentoRequest, UriComponentsBuilder) ResponseEntity~Encaminhamento~
        +encaminhamentos(Long) List~Encaminhamento~
        +agenda(Long, LocalDate) AgendaProfissionalResponse
    }

    class ConsultaController {
        <<RestController>>
        -ConsultaService service
        +criar(CriarConsultaRequest) ResponseEntity~ConsultaResponse~
        +filaDeEmergencia(SituacaoConsulta) List~ConsultaResponse~
        +buscar(Long) ConsultaResponse
        +listar(Long, Long, LocalDate, SituacaoConsulta, ModalidadeConsulta) List~ConsultaResponse~
        +confirmar(Long) ConsultaResponse
        +iniciar(Long) ConsultaResponse
        +concluir(Long, ObservacoesRequest) ConsultaResponse
        +registrarFalta(Long) ConsultaResponse
        +registrarObservacoes(Long, ObservacoesRequest) ConsultaResponse
        +cancelar(Long) ResponseEntity~Void~
    }

    class InternacaoController {
        <<RestController>>
        -InternacaoService service
        +internar(InternacaoRequest, UriComponentsBuilder) ResponseEntity~Internacao~
        +historico(Long) List~HistoricoInternacaoResponse~
        +buscar(Long) Internacao
        +listar(StatusInternacao, Long, Long) List~Internacao~
        +registrarAlta(Long, AltaRequest) Internacao
        +cancelar(Long) Internacao
        +transferir(Long, TransferenciaRequest) Internacao
    }

    class QuartoController {
        <<RestController>>
        -QuartoService service
        +cadastrar(QuartoRequest, UriComponentsBuilder) ResponseEntity~Quarto~
        +listarDisponiveis(Integer, TipoQuarto) List~Quarto~
        +buscar(Long) Quarto
        +listar(SituacaoQuarto, Integer, TipoQuarto) List~Quarto~
        +ocupacao(Long) Quarto
        +atualizar(Long, QuartoRequest) Quarto
        +desativar(Long) ResponseEntity~Void~
        +atualizarSituacao(Long, BloqueioQuartoRequest) Quarto
    }

    class ProcedimentoCirurgicoController {
        <<RestController>>
        -ProcedimentoCirurgicoService service
        +cadastrar(ProcedimentoCirurgicoRequest, UriComponentsBuilder) ResponseEntity~ProcedimentoCirurgico~
        +listar(Long) List~ProcedimentoCirurgico~
        +buscar(Long) ProcedimentoCirurgico
        +iniciar(Long, InicioProcedimentoRequest) ProcedimentoCirurgico
        +concluir(Long, ConclusaoProcedimentoRequest) ProcedimentoCirurgico
        +cancelar(Long) ProcedimentoCirurgico
        +listarDoCirurgiao(Long) List~ProcedimentoCirurgico~
    }

    class AtendimentoController {
        <<RestController>>
        -HistoricoService service
        +listar(Long, Long, String, String, LocalDate, LocalDate) List~AtendimentoResumo~
        +historico(Long, LocalDate, LocalDate) List~AtendimentoResumo~
    }

    class IndicadorController {
        <<RestController>>
        -IndicadorService service
        +painel(LocalDate, LocalDate) PainelIndicadoresResponse
        +consultasRealizadas(LocalDate, LocalDate) ConsultasRealizadasResponse
        +atendimentosPorModalidade(LocalDate, LocalDate) Map~String, Long~
        +ocupacaoQuartos() OcupacaoQuartosResponse
        +atendimentosPorProfissional(LocalDate, LocalDate) List~AtendimentosProfissionalResponse~
    }

    class GlobalExceptionHandler {
        <<RestControllerAdvice>>
    }
    note for GlobalExceptionHandler "Converte as exceções em ErroResponse (ver 03-excecoes.mmd)"

    %% ===================== serviços =====================
    class PacienteService {
        <<Service>>
        -PacienteRepository repository
        -PacienteInternacaoService internacoes
        +criar(PacienteRequest) PacienteResponse
        +buscarPorId(Long) PacienteResponse
        +buscarEntidadePorId(Long) Paciente
        +buscarPorCpf(String) PacienteResponse
        +listar(String, String, int, int) PaginaResponse~PacienteResponse~
        +listar(String, String, boolean, int, int) PaginaResponse~PacienteResponse~
        +atualizar(Long, PacienteRequest) PacienteResponse
        +desativar(Long) void
        +reativar(Long) void
    }

    class PacienteAtendimentoService {
        <<interface>>
        +buscarPorId(Long) Paciente
    }

    class ConsultaConfig {
        <<Configuration>>
        +clock() Clock
        +pacientesDisponiveis(PacienteService) PacienteAtendimentoService
        +profissionaisPendentes() ProfissionalService
    }

    class ProfissionalService {
        <<interface>>
        +buscarPorId(Long) ProfissionalSaude
        +buscarCirurgiao(Long) Cirurgiao
    }

    class ProfissionalCadastroService {
        <<Service>>
        +Comparator~ProfissionalSaude~ POR_NOME$
        +Predicate~ProfissionalSaude~ ATIVO$
        -Map~Long, ProfissionalSaude~ profissionais
        -Map~Long, List~ encaminhamentos
        -Armazem~ProfissionalRegistro~ armazem
        -PacienteAtendimentoService pacientes
        +cadastrar(ProfissionalRequest) ProfissionalSaude
        +todos() List~ProfissionalSaude~
        +atualizar(Long, ProfissionalRequest) ProfissionalSaude
        +buscar(Long) ProfissionalSaude
        +buscarPorId(Long) ProfissionalSaude
        +naArea(Especialidade)$ Predicate~ProfissionalSaude~
        +consultar(Predicate, Comparator, Function) List~R~
        +listar(Especialidade, TipoProfissional) List~ProfissionalSaude~
        +desativar(Long) void
        +adicionarDisponibilidade(Long, DisponibilidadeRequest) Disponibilidade
        +encaminhar(Long, EncaminhamentoRequest) Encaminhamento
        +listarEncaminhamentos(Long) List~Encaminhamento~
        +agenda(Long, LocalDate) AgendaProfissionalResponse
    }

    class ProfissionalDisponivelService {
        <<Service>>
        -ProfissionalCadastroService cadastro
        -AgendaService agenda
        +atendeEm(LocalDateTime, LocalDateTime)$ Predicate~ProfissionalSaude~
        +livreNaAgenda(LocalDateTime, LocalDateTime) Predicate~ProfissionalSaude~
        +listar(Especialidade, LocalDateTime, LocalDateTime) List~ProfissionalSaude~
    }

    class ConsultaService {
        <<Service>>
        +Comparator~Consulta~ POR_HORARIO$
        +Comparator~Consulta~ POR_PRIORIDADE$
        +Predicate~Consulta~ EMERGENCIA_EM_ABERTO$
        -ConsultaRepository repository
        -PacienteAtendimentoService pacientes
        -ProfissionalService profissionais
        -AgendaService agenda
        -Clock clock
        -Armazem~ConsultaRegistro~ armazem
        +criar(CriarConsultaRequest) ConsultaResponse
        +buscar(Long) ConsultaResponse
        +consultar(Predicate, Comparator, Function) List~R~
        +listar(Long, Long, LocalDate, SituacaoConsulta, ModalidadeConsulta) List~ConsultaResponse~
        +filaDeEmergencia(SituacaoConsulta) List~ConsultaResponse~
        +confirmar(Long) ConsultaResponse
        +iniciar(Long) ConsultaResponse
        +concluir(Long, String) ConsultaResponse
        +registrarFalta(Long) ConsultaResponse
        +registrarObservacoes(Long, String) ConsultaResponse
        +cancelar(Long) void
    }

    class InternacaoService {
        <<Service>>
        +Comparator~Internacao~ MAIS_RECENTES_PRIMEIRO$
        +Comparator~Internacao~ ORDEM_CRONOLOGICA$
        -Map~Long, Internacao~ internacoes
        -QuartoService quartoService
        -PacienteAtendimentoService pacientes
        -ProfissionalService profissionais
        -Armazem~InternacaoRegistro~ armazem
        +internar(InternacaoRequest) Internacao
        +buscar(Long) Internacao
        +consultar(Predicate, Comparator, Function) List~R~
        +listar(StatusInternacao, Long, Long) List~Internacao~
        +historico(Long) List~HistoricoInternacaoResponse~
        +listarAtendimentos() List~Atendimento~
        +registrarAlta(Long, LocalDateTime) Internacao
        +cancelar(Long) Internacao
        +transferir(Long, Long) Internacao
    }

    class QuartoService {
        <<Service>>
        +Comparator~Quarto~ POR_NUMERO$
        +Comparator~Quarto~ POR_MAIS_VAGAS$
        +Predicate~Quarto~ ATIVO$
        -Map~Long, Quarto~ quartos
        -Armazem~QuartoRegistro~ armazem
        +cadastrar(QuartoRequest) Quarto
        +buscar(Long) Quarto
        +buscarEntidade(Long) Quarto
        +todos() List~Quarto~
        +consultar(Predicate, Comparator, Function) List~R~
        +listar(SituacaoQuarto, Integer, TipoQuarto) List~Quarto~
        +listarDisponiveis(Integer, TipoQuarto) List~Quarto~
        +atualizarBloqueio(Long, SituacaoQuarto) Quarto
        +atualizar(Long, QuartoRequest) Quarto
        +desativar(Long) void
    }

    class ProcedimentoCirurgicoService {
        <<Service>>
        +Comparator~ProcedimentoCirurgico~ POR_DATA_PREVISTA$
        -ProcedimentoRepositoryMemoria repository
        -ProfissionalService profissionalService
        -PacienteAtendimentoService pacienteService
        -AgendaService agenda
        -Armazem~ProcedimentoRegistro~ armazem
        +cadastrar(ProcedimentoCirurgicoRequest) ProcedimentoCirurgico
        +buscar(Long) ProcedimentoCirurgico
        +consultar(Predicate, Comparator, Function) List~R~
        +listar(Long) List~ProcedimentoCirurgico~
        +iniciar(Long, LocalDateTime) ProcedimentoCirurgico
        +concluir(Long, LocalDateTime, String) ProcedimentoCirurgico
        +cancelar(Long) ProcedimentoCirurgico
    }

    class HistoricoService {
        <<Service>>
        +Comparator~Atendimento~ MAIS_RECENTES_PRIMEIRO$
        -AgendaService agenda
        -PacienteAtendimentoService pacientes
        +todos() List~Atendimento~
        +consultar(Predicate, Comparator, Function) List~R~
        +listar(Long, Long, String, String, LocalDate, LocalDate) List~AtendimentoResumo~
        +historicoDoPaciente(Long, LocalDate, LocalDate) List~AtendimentoResumo~
        +periodo(LocalDate, LocalDate)$ Predicate~Atendimento~
    }

    class IndicadorService {
        <<Service>>
        +Predicate~Atendimento~ CONSULTA$
        +Predicate~Atendimento~ REALIZADA$
        +Predicate~Quarto~ BLOQUEADO$
        -HistoricoService historico
        -QuartoService quartos
        +contarAtendimentos(Predicate) long
        +agruparAtendimentos(Predicate, Function) Map~K, Long~
        +agruparQuartos(Predicate, Function) Map~K, Long~
        +consultasRealizadas(LocalDate, LocalDate) ConsultasRealizadasResponse
        +atendimentosPorModalidade(LocalDate, LocalDate) Map~String, Long~
        +ocupacaoQuartos() OcupacaoQuartosResponse
        +atendimentosPorProfissional(LocalDate, LocalDate) List~AtendimentosProfissionalResponse~
        +painel(LocalDate, LocalDate) PainelIndicadoresResponse
    }

    class AgendaService {
        <<Service>>
        -List~FonteAgenda~ fontes
        +listarAtendimentos() List~Atendimento~
        +validarAusenciaDeConflito(Atendimento) void
        +validarAusenciaDeConflito(Atendimento, Atendimento) void
        +estaLivre(Function, Object, LocalDateTime, LocalDateTime) boolean
        +profissionalLivre(Long, LocalDateTime, LocalDateTime) boolean
    }

    class PacienteInternacaoService {
        <<interface>>
        +possuiInternacaoAtiva(Long) boolean
    }

    class FonteAgenda {
        <<interface>>
        +listarAtendimentos() List~Atendimento~
    }

    class Filtros {
        <<utility>>
        +todos()$ Predicate~T~
        +igual(Function, V)$ Predicate~T~
        +entre(Function, LocalDate, LocalDate)$ Predicate~T~
        +aplicar(Collection, Predicate, Comparator, Function)$ List~R~
        +contar(Collection, Predicate)$ long
        +contarPor(Collection, Predicate, Function)$ Map~K, Long~
    }

    %% ===================== repositórios =====================
    class PacienteRepository {
        <<interface>>
        +salvar(Paciente) Paciente
        +buscarPorId(Long) Optional~Paciente~
        +buscarPorCpf(String) Optional~Paciente~
        +existePorCpf(String) boolean
        +listar(String, String) List~Paciente~
        +remover(Long) void
    }

    class PacienteRepositoryEmMemoria {
        -Map~Long, Paciente~ porId
    }

    class PacienteRepositoryPersistente {
        <<Repository>>
        -PacienteRepositoryEmMemoria memoria
        -PacienteRegistroRepository banco
    }

    class ConsultaRepository {
        <<interface>>
        +proximoId() Long
        +reservarIdentificador(Long) void
        +adicionar(Consulta) void
        +buscarPorId(Long) Optional~Consulta~
        +listar() List~Consulta~
    }

    class ConsultaRepositoryMemoria {
        <<Repository>>
        -Map~Long, Consulta~ consultas
        +listarAtendimentos() List~Atendimento~
    }

    class ProcedimentoRepositoryMemoria {
        <<Repository>>
        -ConcurrentHashMap~Long, ProcedimentoCirurgico~ procedimentos
        +proximoId() Long
        +reservarIdentificador(Long) void
        +adicionar(ProcedimentoCirurgico) void
        +buscarPorId(Long) Optional~ProcedimentoCirurgico~
        +listar() List~ProcedimentoCirurgico~
        +listarAtendimentos() List~Atendimento~
    }

    class Armazem~R~ {
        <<interface>>
        +salvar(R) R
        +todos() List~R~
        +volatil()$ Armazem~R~
    }

    %% ===================== controller -> service =====================
    PacienteController --> PacienteService
    ProfissionalController --> ProfissionalCadastroService
    ProfissionalController --> ProfissionalDisponivelService
    ConsultaController --> ConsultaService
    InternacaoController --> InternacaoService
    QuartoController --> QuartoService
    ProcedimentoCirurgicoController --> ProcedimentoCirurgicoService
    AtendimentoController --> HistoricoService
    IndicadorController --> IndicadorService

    %% ===================== service -> service e fronteiras =====================
    ProfissionalService <|.. ProfissionalCadastroService
    FonteAgenda <|.. InternacaoService
    PacienteInternacaoService <|.. InternacaoService
    ConsultaConfig ..> PacienteService : buscarEntidadePorId()
    ConsultaConfig ..> PacienteAtendimentoService : cria
    ProfissionalCadastroService --> PacienteAtendimentoService
    ProfissionalDisponivelService --> ProfissionalCadastroService
    ProfissionalDisponivelService --> AgendaService
    ConsultaService --> PacienteAtendimentoService
    ConsultaService --> ProfissionalService
    ConsultaService --> AgendaService
    InternacaoService --> QuartoService
    InternacaoService --> PacienteAtendimentoService
    InternacaoService --> ProfissionalService
    ProcedimentoCirurgicoService --> ProfissionalService
    ProcedimentoCirurgicoService --> PacienteAtendimentoService
    ProcedimentoCirurgicoService --> AgendaService
    HistoricoService --> AgendaService
    HistoricoService --> PacienteAtendimentoService
    IndicadorService --> HistoricoService
    IndicadorService --> QuartoService
    AgendaService "1" o-- "0..*" FonteAgenda : fontes

    %% ===================== uso de Filtros =====================
    ProfissionalCadastroService ..> Filtros
    ConsultaService ..> Filtros
    InternacaoService ..> Filtros
    QuartoService ..> Filtros
    ProcedimentoCirurgicoService ..> Filtros
    HistoricoService ..> Filtros
    IndicadorService ..> Filtros

    %% ===================== service -> repository =====================
    PacienteService --> PacienteRepository
    PacienteService --> PacienteInternacaoService
    ConsultaService --> ConsultaRepository
    ProcedimentoCirurgicoService --> ProcedimentoRepositoryMemoria
    PacienteRepository <|.. PacienteRepositoryEmMemoria
    PacienteRepository <|.. PacienteRepositoryPersistente
    PacienteRepositoryPersistente *-- PacienteRepositoryEmMemoria : memoria
    ConsultaRepository <|.. ConsultaRepositoryMemoria
    FonteAgenda <|.. ConsultaRepositoryMemoria
    FonteAgenda <|.. ProcedimentoRepositoryMemoria
    ProfissionalCadastroService --> Armazem
    ConsultaService --> Armazem
    InternacaoService --> Armazem
    QuartoService --> Armazem
    ProcedimentoCirurgicoService --> Armazem
```

---

## 3. Hierarquia de exceções

Todas as exceções de negócio derivam de `HospitalException`, que carrega o código
e o status HTTP; o `GlobalExceptionHandler` as converte em `ErroResponse`.

```mermaid
%%{init: {"htmlLabels": false}}%%
classDiagram
    direction LR

    %% Hierarquia de exceções: modulos/comum/service, mais CondicaoAtendimentoException
    %% (modulos/consultas/service). Código e status HTTP de cada uma na tabela de
    %% docs/diagrama-de-classes.md. Getters omitidos.

    class RuntimeException {
        <<java.lang>>
    }

    class HospitalException {
        <<abstract>>
        -String codigo
        -HttpStatus status
        -List~String~ detalhes
        #HospitalException(String codigo, HttpStatus status, String mensagem)
        #HospitalException(String codigo, HttpStatus status, String mensagem, List~String~ detalhes)
        +getCodigo() String
        +getStatus() HttpStatus
        +getDetalhes() List~String~
    }

    class RecursoNaoEncontradoException {
        +RecursoNaoEncontradoException(String recurso, Object id)
    }

    class DadosInvalidosException {
        +DadosInvalidosException(Map~String, String~ erros)
        +DadosInvalidosException(String mensagem, List~String~ detalhes)
    }

    class RegraDeNegocioException {
        <<abstract>>
        #RegraDeNegocioException(String codigo, String mensagem)
        #RegraDeNegocioException(String codigo, HttpStatus status, String mensagem)
        #RegraDeNegocioException(String codigo, HttpStatus status, String mensagem, List~String~ detalhes)
    }

    class AltaInvalidaException {
        +AltaInvalidaException(String mensagem)
    }

    class AtendimentoIndisponivelException {
        +AtendimentoIndisponivelException(String mensagem)
    }

    class CondicaoAtendimentoException {
        +CondicaoAtendimentoException(String codigo, String mensagem)
    }

    class ConflitoDisponibilidadeException {
        +ConflitoDisponibilidadeException()
    }

    class NumeroQuartoDuplicadoException {
        +NumeroQuartoDuplicadoException(String numero)
    }

    class PacienteComInternacaoAtivaException {
        -String nomePaciente
        +PacienteComInternacaoAtivaException(String nomePaciente)
    }

    class PacienteJaInternadoException {
        -String cpf
        +PacienteJaInternadoException(String cpf)
    }

    class ProfissionalIncompativelException {
        +ProfissionalIncompativelException(String mensagem)
    }

    class QuartoIndisponivelException {
        -String numeroQuarto
        +QuartoIndisponivelException(String numeroQuarto)
    }

    class QuartoOcupadoException {
        -String numeroQuarto
        +QuartoOcupadoException(String numeroQuarto)
    }

    class QuartoSemVagasException {
        -String numeroQuarto
        -int capacidadeMaxima
        +QuartoSemVagasException(String numeroQuarto, int capacidadeMaxima)
    }

    class RegistroDuplicadoException {
        -String campo
        -String valor
        +RegistroDuplicadoException(String campo, String valor)
    }

    class RegistroProfissionalDuplicadoException {
        +RegistroProfissionalDuplicadoException(String registro)
    }

    class TipoQuartoIncompativelException {
        -String tipo
        -int capacidadeInformada
        -int capacidadeMinima
        -int capacidadeMaxima
        +TipoQuartoIncompativelException(String tipo, int capacidadeInformada, int capacidadeMinima, int capacidadeMaxima)
    }

    class TransicaoInvalidaException {
        +TransicaoInvalidaException(String mensagem)
    }

    class ErroResponse {
        -LocalDateTime timestamp
        -int status
        -String codigo
        -String mensagem
        -String caminho
        -List~String~ detalhes
    }

    class GlobalExceptionHandler {
        <<RestControllerAdvice>>
        +tratarHospitalException(HospitalException, HttpServletRequest) ResponseEntity~ErroResponse~
        +tratarAtendimentoIndisponivel(AtendimentoIndisponivelException, HttpServletRequest) ResponseEntity~ErroResponse~
        +tratarProfissionalIncompativel(ProfissionalIncompativelException, HttpServletRequest) ResponseEntity~ErroResponse~
        +tratarQuartoSemVagas(QuartoSemVagasException, HttpServletRequest) ResponseEntity~ErroResponse~
        +tratarTipoQuartoIncompativel(TipoQuartoIncompativelException, HttpServletRequest) ResponseEntity~ErroResponse~
        +tratarErrosDeValidacao(BindException, HttpServletRequest) ResponseEntity~ErroResponse~
        +tratarViolacaoDeRestricao(ConstraintViolationException, HttpServletRequest) ResponseEntity~ErroResponse~
        +tratarRequisicaoInvalida(Exception, HttpServletRequest) ResponseEntity~ErroResponse~
        +tratarArgumentoInvalido(IllegalArgumentException, HttpServletRequest) ResponseEntity~ErroResponse~
        +tratarRotaNaoEncontrada(NoHandlerFoundException, HttpServletRequest) ResponseEntity~ErroResponse~
        +tratarMetodoNaoSuportado(HttpRequestMethodNotSupportedException, HttpServletRequest) ResponseEntity~ErroResponse~
        +tratarErroInterno(Exception, HttpServletRequest) ResponseEntity~ErroResponse~
        -resposta(HttpStatus, String, String, HttpServletRequest, List~String~) ResponseEntity~ErroResponse~
    }

    RuntimeException <|-- HospitalException
    HospitalException <|-- RecursoNaoEncontradoException
    HospitalException <|-- DadosInvalidosException
    HospitalException <|-- RegraDeNegocioException

    RegraDeNegocioException <|-- AltaInvalidaException
    RegraDeNegocioException <|-- AtendimentoIndisponivelException
    RegraDeNegocioException <|-- CondicaoAtendimentoException
    RegraDeNegocioException <|-- ConflitoDisponibilidadeException
    RegraDeNegocioException <|-- NumeroQuartoDuplicadoException
    RegraDeNegocioException <|-- PacienteComInternacaoAtivaException
    RegraDeNegocioException <|-- PacienteJaInternadoException
    RegraDeNegocioException <|-- ProfissionalIncompativelException
    RegraDeNegocioException <|-- QuartoIndisponivelException
    RegraDeNegocioException <|-- QuartoOcupadoException
    RegraDeNegocioException <|-- QuartoSemVagasException
    RegraDeNegocioException <|-- RegistroDuplicadoException
    RegraDeNegocioException <|-- RegistroProfissionalDuplicadoException
    RegraDeNegocioException <|-- TipoQuartoIncompativelException
    RegraDeNegocioException <|-- TransicaoInvalidaException

    GlobalExceptionHandler ..> HospitalException : trata
    GlobalExceptionHandler ..> ErroResponse : produz
```

| Exceção | HTTP | Código | Quando |
|---|---|---|---|
| `RecursoNaoEncontradoException` | 404 | `RECURSO_NAO_ENCONTRADO` | Id inexistente; paciente inexistente no encaminhamento (RN21) |
| `DadosInvalidosException` | 400 | `DADOS_INVALIDOS` | Falha de validação de campo (RN2) |
| `AltaInvalidaException` | 422 | `ALTA_INVALIDA` | Alta anterior à entrada |
| `ProfissionalIncompativelException` | 422 | `PROFISSIONAL_INCOMPATIVEL` | Especialidade divergente (RN11) ou profissional sem habilitação cirúrgica (RN12) |
| `TipoQuartoIncompativelException` | 422 | `TIPO_QUARTO_INCOMPATIVEL` | Capacidade fora da faixa do tipo de quarto (RN16) |
| `AtendimentoIndisponivelException` | 409 | `ATENDIMENTO_INDISPONIVEL` | Profissional, paciente ou sala ocupados no período (RN3, RN13, RN14); emergência já aberta (RN18) |
| `CondicaoAtendimentoException` | 409 | `PARTICIPANTE_INATIVO` ou `FORA_DA_DISPONIBILIDADE` | Paciente ou profissional inativo (RN20); horário fora da disponibilidade |
| `ConflitoDisponibilidadeException` | 409 | `CONFLITO_DE_DISPONIBILIDADE` | Janelas sobrepostas no mesmo dia (RN8) |
| `NumeroQuartoDuplicadoException` | 409 | `NUMERO_QUARTO_DUPLICADO` | Número de quarto já usado |
| `PacienteJaInternadoException` | 409 | `PACIENTE_JA_INTERNADO` | Paciente com internação ativa (RN4, RN15) |
| `QuartoIndisponivelException` | 409 | `QUARTO_INDISPONIVEL` | Quarto em manutenção, interditado ou desativado (RN4, RN17) |
| `QuartoOcupadoException` | 409 | `QUARTO_OCUPADO` | Editar ou desativar quarto com internação ativa (RN17) |
| `PacienteComInternacaoAtivaException` | 409 | `PACIENTE_COM_INTERNACAO_ATIVA` | Desativar paciente com internação ativa (RN22) |
| `QuartoSemVagasException` | 409 | `QUARTO_SEM_VAGAS` | Quarto lotado (RN5, RN15) |
| `RegistroDuplicadoException` | 409 | `REGISTRO_DUPLICADO` | CPF já cadastrado |
| `RegistroProfissionalDuplicadoException` | 409 | `REGISTRO_PROFISSIONAL_DUPLICADO` | Registro profissional repetido (RN8) |
| `TransicaoInvalidaException` | 409 | `TRANSICAO_INVALIDA` | Transição de estado proibida em consulta, procedimento ou internação (RN9, RN19) |

Além delas, o handler responde `405` (`METODO_NAO_PERMITIDO`) e `500`
(`ERRO_INTERNO`), e o `ConsultaConfig` usa uma `HospitalException` anônima com
`503` (`CADASTRO_INDISPONIVEL`) quando não há um `ProfissionalService` registrado.

---

## 4. Máquinas de estado

Os diagramas seguem as tabelas de transição do código. Qualquer transição fora
delas lança `TransicaoInvalidaException` (409).

### 4.1 Consulta (`StatusConsulta`)

```mermaid
stateDiagram-v2
    direction LR

    %% Transições de StatusConsulta.permite(), validadas por Transicoes.validar()
    %% dentro de Consulta. Tentativa fora da tabela: TransicaoInvalidaException (409).

    [*] --> AGENDADA : new ConsultaRotina ou ConsultaEspecializada
    [*] --> CONFIRMADA : new AtendimentoEmergencia

    AGENDADA --> CONFIRMADA : confirmar()
    AGENDADA --> CANCELADA : cancelar()
    AGENDADA --> NAO_COMPARECEU : registrarNaoComparecimento()

    CONFIRMADA --> EM_ATENDIMENTO : iniciar()
    CONFIRMADA --> CANCELADA : cancelar()
    CONFIRMADA --> NAO_COMPARECEU : registrarNaoComparecimento()

    EM_ATENDIMENTO --> CONCLUIDA : concluir(observacoes)
    EM_ATENDIMENTO --> CANCELADA : cancelar()

    CONCLUIDA --> [*]
    CANCELADA --> [*]
    NAO_COMPARECEU --> [*]

    note right of CONFIRMADA
        Emergência nasce aqui: a chegada confirma a presença.
        A API mostra AGUARDANDO (SituacaoConsulta.de).
        Na emergência, confirmar() e registrarNaoComparecimento()
        lançam TransicaoInvalidaException.
    end note

    note right of CONCLUIDA
        Estado final. registrarObservacoes() só é aceito aqui.
        Para reatender, cria-se uma consulta nova.
    end note
```

### 4.2 Procedimento cirúrgico (`StatusProcedimento`)

```mermaid
stateDiagram-v2
    direction LR

    %% Transições de StatusProcedimento.permite() (EstadoTransicionavel), conferidas
    %% por ProcedimentoCirurgico.exigirTransicao(). Fora da tabela: TransicaoInvalidaException (409).

    [*] --> AGENDADO : new ProcedimentoCirurgico

    AGENDADO --> EM_ANDAMENTO : iniciar(dataHoraInicio)
    AGENDADO --> CANCELADO : cancelar()

    EM_ANDAMENTO --> CONCLUIDO : concluir(dataHoraConclusao, observacoesPosOperatorias)
    EM_ANDAMENTO --> CANCELADO : cancelar()

    CONCLUIDO --> [*]
    CANCELADO --> [*]

    note right of AGENDADO
        Não existe transição AGENDADO para CONCLUIDO:
        o procedimento só conclui depois de iniciado (RN9).
    end note

    note right of EM_ANDAMENTO
        iniciar() grava dataHoraEfetiva.
        concluir() exige dataHoraConclusao
        igual ou posterior ao início efetivo.
    end note
```

### 4.3 Internação (`StatusInternacao`)

```mermaid
stateDiagram-v2
    direction LR

    %% StatusInternacao não implementa EstadoTransicionavel: cada método de Internacao
    %% exige status ATIVA e lança TransicaoInvalidaException (409) nos demais casos.

    [*] --> ATIVA : new Internacao

    ATIVA --> ALTA_CONCEDIDA : registrarAlta(dataEfetivaAlta)
    ATIVA --> TRANSFERIDA : registrarTransferencia(dataTransferencia)
    ATIVA --> CANCELADA : cancelar(momento)

    ALTA_CONCEDIDA --> [*]
    TRANSFERIDA --> [*]
    CANCELADA --> [*]

    note right of ATIVA
        Ocupa um leito do quarto (Quarto.ocupar).
        As três saídas liberam o leito (Quarto.liberar)
        e preservam o registro no histórico.
    end note

    note right of TRANSFERIDA
        InternacaoService.transferir() encerra esta internação
        e cria outra, ATIVA, no quarto de destino.
    end note
```

### 4.4 Situação do quarto (`SituacaoQuarto`)

A situação do quarto não é um estado gravado: `getSituacao()` a calcula. O
diagrama mostra como cada operação de `Quarto` a altera.

```mermaid
stateDiagram-v2
    direction LR

    %% A situação não é armazenada: Quarto.getSituacao() a calcula a partir de
    %% ativo, bloqueio e ocupação. O diagrama mostra como cada operação a altera.

    [*] --> DISPONIVEL : new Quarto

    DISPONIVEL --> OCUPADO : ocupar() no último leito
    OCUPADO --> DISPONIVEL : liberar()

    DISPONIVEL --> MANUTENCAO : definirBloqueio(MANUTENCAO) [sem internação ativa]
    DISPONIVEL --> INTERDITADO : definirBloqueio(INTERDITADO) [sem internação ativa]
    MANUTENCAO --> INTERDITADO : definirBloqueio(INTERDITADO)
    INTERDITADO --> MANUTENCAO : definirBloqueio(MANUTENCAO)
    MANUTENCAO --> DISPONIVEL : definirBloqueio(null)
    INTERDITADO --> DISPONIVEL : definirBloqueio(null)

    DISPONIVEL --> DESATIVADO : desativar() [sem internação ativa]
    MANUTENCAO --> DESATIVADO : desativar()
    INTERDITADO --> DESATIVADO : desativar()

    DESATIVADO --> [*]

    note right of DISPONIVEL
        getSituacao(): DESATIVADO se ativo é falso;
        senão o bloqueio, se houver; senão OCUPADO
        quando a ocupação atinge capacidadeMaxima;
        senão DISPONIVEL.
    end note

    note right of DESATIVADO
        Desativação lógica e sem volta: o quarto sai da
        listagem padrão e das vagas, mas segue acessível
        pelo id e no histórico de internações.
    end note
```

---

## 5. Persistência

Cada serviço guarda um `Armazem<XRegistro>`. Os registros são entidades JPA que
guardam ids, nunca objetos de outro módulo, e se convertem no modelo por
`de()` e `paraModelo()` ([ADR 0009](decisoes/0009-persistencia-h2-com-registros.md)).

```mermaid
%%{init: {"htmlLabels": false}}%%
classDiagram
    direction TB

    %% Persistência em H2 (ADR 0009). Cada serviço guarda um Armazem<XRegistro>:
    %% recebe o XRegistroRepository pelo construtor e, sem banco, usa Armazem.volatil().
    %% Os registros são entidades JPA que guardam ids, nunca objetos de outro módulo.

    class Armazem~R~ {
        <<interface>>
        +salvar(R registro) R
        +todos() List~R~
        +volatil()$ Armazem~R~
    }

    class JpaRepository~T, ID~ {
        <<interface>>
        +save(S entity) S
        +findAll() List~T~
        +deleteById(ID id) void
    }

    class PacienteRegistroRepository {
        <<interface>>
    }
    class ProfissionalRegistroRepository {
        <<interface>>
    }
    class ConsultaRegistroRepository {
        <<interface>>
    }
    class InternacaoRegistroRepository {
        <<interface>>
    }
    class ProcedimentoRegistroRepository {
        <<interface>>
    }
    class QuartoRegistroRepository {
        <<interface>>
    }

    class PacienteRepositoryPersistente {
        <<Repository>>
        -PacienteRepositoryEmMemoria memoria
        -PacienteRegistroRepository banco
    }

    class PacienteRegistro {
        <<Entity>>
        -Long id
        -String nome
        -String cpf
        -LocalDate dataNascimento
        -String telefone
        -String email
        -boolean ativo
        -String logradouro
        -String numero
        -String complemento
        -String bairro
        -String cidade
        -UF uf
        -String cep
        +de(Paciente paciente)$ PacienteRegistro
        +paraModelo() Paciente
    }

    class ProfissionalRegistro {
        <<Entity>>
        -Long id
        -TipoProfissional tipo
        -String nome
        -String registroProfissional
        -String telefone
        -String email
        -boolean ativo
        -Especialidade especialidade
        -String areaCirurgica
        -List~DisponibilidadeRegistro~ disponibilidades
        -List~EncaminhamentoRegistro~ encaminhamentos
        +de(ProfissionalSaude profissional, List~Encaminhamento~ encaminhamentos)$ ProfissionalRegistro
        +paraModelo() ProfissionalSaude
        +encaminhamentosDoModelo() List~Encaminhamento~
    }

    class DisponibilidadeRegistro {
        <<Embeddable>>
        -Long id
        -DiaSemana diaSemana
        -LocalTime horaInicio
        -LocalTime horaFim
    }

    class EncaminhamentoRegistro {
        <<Embeddable>>
        -Long pacienteId
        -Especialidade especialidade
        -String motivo
    }

    class ConsultaRegistro {
        <<Entity>>
        -Long id
        -ModalidadeConsulta modalidade
        -Long pacienteId
        -Long profissionalId
        -String motivo
        -LocalDateTime criadoEm
        -LocalDateTime inicio
        -Integer duracaoMinutos
        -Especialidade especialidade
        -PrioridadeEmergencia prioridade
        -StatusConsulta status
        -String observacoes
        -LocalDateTime iniciadoEm
        -LocalDateTime concluidoEm
        +de(Consulta consulta)$ ConsultaRegistro
    }

    class InternacaoRegistro {
        <<Entity>>
        -Long id
        -Long pacienteId
        -Long profissionalId
        -Long quartoId
        -LocalDateTime dataEntrada
        -LocalDate dataPrevistaAlta
        -LocalDateTime dataEfetivaAlta
        -String motivo
        -String observacoes
        -StatusInternacao status
        +de(Internacao internacao)$ InternacaoRegistro
    }

    class ProcedimentoRegistro {
        <<Entity>>
        -Long id
        -Long pacienteId
        -Long cirurgiaoId
        -String descricao
        -String tipoCirurgia
        -String salaCirurgica
        -int duracaoMinutos
        -String observacoesPreOperatorias
        -String observacoesPosOperatorias
        -LocalDateTime dataHoraPrevista
        -LocalDateTime dataHoraEfetiva
        -LocalDateTime dataHoraConclusao
        -StatusProcedimento status
        +de(ProcedimentoCirurgico procedimento)$ ProcedimentoRegistro
    }

    class QuartoRegistro {
        <<Entity>>
        -Long id
        -String numero
        -int andar
        -int capacidadeMaxima
        -TipoQuarto tipo
        -SituacaoQuarto bloqueio
        -Boolean ativo
        +de(Quarto quarto)$ QuartoRegistro
        +paraModelo() Quarto
    }

    JpaRepository <|-- PacienteRegistroRepository
    JpaRepository <|-- ProfissionalRegistroRepository
    JpaRepository <|-- ConsultaRegistroRepository
    JpaRepository <|-- InternacaoRegistroRepository
    JpaRepository <|-- ProcedimentoRegistroRepository
    JpaRepository <|-- QuartoRegistroRepository
    Armazem <|-- PacienteRegistroRepository
    Armazem <|-- ProfissionalRegistroRepository
    Armazem <|-- ConsultaRegistroRepository
    Armazem <|-- InternacaoRegistroRepository
    Armazem <|-- ProcedimentoRegistroRepository
    Armazem <|-- QuartoRegistroRepository

    PacienteRepositoryPersistente --> PacienteRegistroRepository : banco
    PacienteRegistroRepository ..> PacienteRegistro
    ProfissionalRegistroRepository ..> ProfissionalRegistro
    ConsultaRegistroRepository ..> ConsultaRegistro
    InternacaoRegistroRepository ..> InternacaoRegistro
    ProcedimentoRegistroRepository ..> ProcedimentoRegistro
    QuartoRegistroRepository ..> QuartoRegistro
    ProfissionalRegistro "1" *-- "0..*" DisponibilidadeRegistro : disponibilidades
    ProfissionalRegistro "1" *-- "0..*" EncaminhamentoRegistro : encaminhamentos
```

---

## 6. Decisões de modelagem

### 6.1 `Atendimento` genérica no módulo `comum`

`Atendimento<P extends Pessoa, R extends Pessoa>` concentra o que todo atendimento
tem (paciente, profissional, criação, observações, intervalo e a comparação de
agenda) sem que `comum` dependa de `pacientes` ou `profissionais`. Cada subclasse
fixa os tipos: `Consulta` e `Internacao` usam `<Paciente, ProfissionalSaude>`, e
`ProcedimentoCirurgico` usa `<Paciente, Cirurgiao>`, de modo que só um cirurgião
pode responder por um procedimento já na compilação.

### 6.2 `Consulta` e `ConsultaAgendada` abstratas

> *"O sistema deverá representar essas características sem duplicar desnecessariamente os atributos e comportamentos comuns."*

As três modalidades compartilham `motivo`, `status` e a máquina de seis estados,
que ficam em `Consulta`. Só rotina e especializada têm horário marcado, duração e
agenda, que ficam em `ConsultaAgendada`. A emergência herda direto de `Consulta`:
começa na chegada, nasce `CONFIRMADA` (a API a mostra como `AGUARDANDO`) e
`ocupaAgenda()` devolve `false`, então não entra na verificação de conflito.

### 6.3 `validarCondicoes()` abstrato, uma versão por modalidade

> *"Cada modalidade deverá implementar sua própria lógica de validação das condições necessárias para a realização do atendimento."*

| Classe | O que valida |
|---|---|
| `ConsultaRotina` | `validarAgenda()`: participantes ativos, intervalo dentro de uma `Disponibilidade` e agenda livre no `AgendaService` |
| `ConsultaEspecializada` | `validarCompatibilidade()` (RN11) e depois `validarAgenda()` |
| `AtendimentoEmergencia` | Só `validarParticipantes()`: a emergência não ocupa agenda |
| `ProcedimentoCirurgico` | Campos obrigatórios e duração entre 1 e 1440 minutos; o serviço confere a agenda de cirurgião, paciente e sala |
| `Internacao` | Campos obrigatórios; bloqueio e vagas são conferidos por `Quarto.ocupar()` |

### 6.4 Transições protegidas no domínio

`StatusConsulta` e `StatusProcedimento` implementam `EstadoTransicionavel<E>`: o
próprio enum diz para onde pode ir, e `Transicoes.validar()` ou
`ProcedimentoCirurgico.exigirTransicao()` recusam o resto. `StatusInternacao` não
precisa da tabela, porque só `ATIVA` tem saída: cada método de `Internacao` exige
`ATIVA`. Consultas, procedimentos e internações nunca são apagados; cancelar é
mudar o status, e o histórico continua completo (RN6).

### 6.5 Referências por identificador entre módulos

`Internacao` guarda `quartoId`, `Encaminhamento` guarda `pacienteId` e
`clinicoGeralId`, e `Quarto` guarda os ids das internações ativas. Assim nenhum
módulo carrega objetos de outro que ele não importa, e os registros de
persistência gravam só ids. As associações com objeto ficam onde a dependência já
existe: `Atendimento` com `Pessoa`, `Paciente` com `Endereco` e `ProfissionalSaude`
com `Disponibilidade`.

### 6.6 Uma agenda para todos os atendimentos

`AgendaService` reúne as `FonteAgenda` (consultas, procedimentos e internações) e
aplica a mesma comparação a profissional, paciente e sala, cada um descrito por uma
`Function` que extrai o recurso. A mesma lista alimenta o `HistoricoService`, então
agenda e histórico não divergem.

### 6.7 `Encaminhamento` como objeto próprio

> *"Pode encaminhar pacientes para atendimento especializado."*

`ClinicoGeral.encaminhar()` cria um `Encaminhamento` com paciente, especialidade de
destino e motivo, que fica registrado para consulta posterior
(`GET /profissionais/{id}/encaminhamentos`). Só o clínico geral tem esse método.

---

## 7. Rastreabilidade

### 7.1 Enunciado

| O enunciado pede | Onde está no modelo |
|---|---|
| Clínico geral que encaminha pacientes | `ClinicoGeral.encaminhar()` e `Encaminhamento` |
| Especialista com área de atuação e busca por área | `Especialista.especialidade`, `atuaNaArea()` e `GET /profissionais?especialidade=` |
| Cirurgião com registro de procedimentos | `Cirurgiao` e `ProcedimentoCirurgico` (`Atendimento<Paciente, Cirurgiao>`) |
| Consulta de rotina | `ConsultaRotina` |
| Consulta especializada com profissional compatível | `ConsultaEspecializada.validarCompatibilidade()` |
| Emergência com prioridade e fila | `AtendimentoEmergencia`, `PrioridadeEmergencia` e `ConsultaService.POR_PRIORIDADE` |
| Procedimento com pré e pós-operatório, previsto e efetivo | `ProcedimentoCirurgico` |
| Sem duplicar atributos e comportamentos comuns | `Pessoa`, `ProfissionalSaude`, `Atendimento`, `Consulta` e `ConsultaAgendada` abstratas |
| Cada modalidade valida suas condições | `validarCondicoes()` abstrato, implementado em 5 classes |
| Seis situações da consulta | `StatusConsulta` e a máquina da seção 4.1 |
| Impedir alterações incompatíveis | `EstadoTransicionavel`, `Transicoes` e `TransicaoInvalidaException` |
| Sem valores textuais livres | 12 enumerações; nenhum estado é `String` |
| Procedimento não conclui sem iniciar | Ausência da transição `AGENDADO` para `CONCLUIDO` |
| Tipos de quarto | `TipoQuarto` com faixa de leitos por tipo (RN16) |

### 7.2 Regras de negócio

Detalhe de cada regra em [regras-de-negocio.md](regras-de-negocio.md).

| Regra | Onde aparece nos diagramas | Exceção |
|---|---|---|
| RN1 | `Atendimento "0..*" --> "1" Pessoa : paciente`; o paciente não guarda listas | |
| RN2 | `Atendimento` exige `paciente` e `profissional`; `Campos.exigir()` | `DadosInvalidosException` |
| RN3 | `Atendimento.conflitaCom()`, restrição do profissional no `AgendaService`, `Disponibilidade.contem()` | `AtendimentoIndisponivelException` |
| RN4 | `Quarto.estaDisponivel()` e `Quarto.ocupar()`; `InternacaoService.internar()` | `QuartoIndisponivelException`, `PacienteJaInternadoException` |
| RN5 | `Quarto.ocupar()` e `getVagasDisponiveis()` | `QuartoSemVagasException` |
| RN6 | `HistoricoService` sobre `AgendaService.listarAtendimentos()`; estados finais nas máquinas da seção 4 | |
| RN7 | Validação em DTO, serviço, modelo (`Campos`) e banco; subclasses de `RegraDeNegocioException` | `RegraDeNegocioException` |
| RN8 | `ProfissionalSaude` abstrata e subclasses; `Disponibilidade.sobrepoe()` | `RegistroProfissionalDuplicadoException`, `ConflitoDisponibilidadeException` |
| RN9 | `StatusProcedimento.permite()` sem `AGENDADO` para `CONCLUIDO` (seção 4.2) | `TransicaoInvalidaException` |
| RN10 | `Quarto.getSituacao()` derivada (seção 4.4); `InternacaoService` ocupa e libera o leito | `QuartoIndisponivelException`, `QuartoSemVagasException` |
| RN11 | `ConsultaEspecializada.validarCompatibilidade()` e `Especialista.atendeNaEspecialidade()` | `ProfissionalIncompativelException` |
| RN12 | `ProcedimentoCirurgico` com `R = Cirurgiao`; `ProfissionalService.buscarCirurgiao()` | `ProfissionalIncompativelException` |
| RN13 | Restrição do paciente no `AgendaService` | `AtendimentoIndisponivelException` |
| RN14 | `ProcedimentoCirurgico.salaCirurgica` e `getLocalReservado()`; restrição da sala no `AgendaService` | `AtendimentoIndisponivelException` |
| RN15 | `Quarto.ocupar()` e `liberar()`, `Internacao.registrarAlta()`, `InternacaoService.historico()` | `QuartoSemVagasException`, `PacienteJaInternadoException` |
| RN16 | `TipoQuarto.validarCapacidade()` | `TipoQuartoIncompativelException` |
| RN17 | `Quarto.redefinir()`, `Quarto.desativar()` e `SituacaoQuarto.DESATIVADO` | `QuartoOcupadoException` |
| RN18 | `ConsultaService.EMERGENCIA_EM_ABERTO` | `AtendimentoIndisponivelException` |
| RN19 | `Internacao.cancelar(momento)` e `InternacaoService.cancelar()` (seção 4.3) | `TransicaoInvalidaException` |
| RN20 | `Pessoa.desativar()`; `ProfissionalDisponivelService` com `ATIVO`, `naArea`, `atendeEm` e `livreNaAgenda` | `CondicaoAtendimentoException`, `ProfissionalIncompativelException`, `DadosInvalidosException` |
| RN21 | `ProfissionalCadastroService.encaminhar()` usa `PacienteAtendimentoService.buscarPorId()` | `RecursoNaoEncontradoException` |
| RN22 | `PacienteService.desativar()` consulta `PacienteInternacaoService.possuiInternacaoAtiva()`, implementada por `InternacaoService` | `PacienteComInternacaoAtivaException` |

---

## Arquivos

| Arquivo | Conteúdo |
|---|---|
| [`diagramas/01-dominio.mmd`](diagramas/01-dominio.mmd) | Modelo de domínio |
| [`diagramas/02-camadas.mmd`](diagramas/02-camadas.mmd) | Arquitetura em camadas |
| [`diagramas/03-excecoes.mmd`](diagramas/03-excecoes.mmd) | Hierarquia de exceções |
| [`diagramas/04-estados-consulta.mmd`](diagramas/04-estados-consulta.mmd) | Máquina de estados da consulta |
| [`diagramas/05-estados-procedimento.mmd`](diagramas/05-estados-procedimento.mmd) | Máquina de estados do procedimento cirúrgico |
| [`diagramas/06-estados-internacao.mmd`](diagramas/06-estados-internacao.mmd) | Máquina de estados da internação |
| [`diagramas/07-situacao-quarto.mmd`](diagramas/07-situacao-quarto.mmd) | Situação calculada do quarto |
| [`diagramas/08-persistencia.mmd`](diagramas/08-persistencia.mmd) | Registros JPA e `Armazem` |
| [`diagramas/dominio.puml`](diagramas/dominio.puml) | Modelo de domínio em PlantUML |
| [`diagramas/diagrama-classes.html`](diagramas/diagrama-classes.html) | Todos os diagramas renderizados, com zoom e download em `.svg` |
