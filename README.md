<div align="center">

# Vitalis

### Sistema de Informação Hospitalar

*Um hospital de médio porte trocando papel por software, modelado módulo a módulo.*

[![status](https://img.shields.io/badge/status-sprint%203%20conclu%C3%ADda-6E56CF?style=flat-square)](#-roadmap)
[![arquitetura](https://img.shields.io/badge/arquitetura-modular%20em%20camadas-1D9E75?style=flat-square)](#-arquitetura)
[![disciplina](https://img.shields.io/badge/disciplina-programa%C3%A7%C3%A3o%20modular-378ADD?style=flat-square)](#-sobre-o-projeto)
[![licença](https://img.shields.io/badge/licen%C3%A7a-MIT-888780?style=flat-square)](LICENSE)

</div>

---

## Índice

- [Sobre o projeto](#-sobre-o-projeto)
- [Entregas por sprint](#-entregas-por-sprint)
- [Telas](#-telas)
- [O problema](#-o-problema)
- [Arquitetura](#-arquitetura)
- [Os módulos](#-os-módulos)
- [Modelo de domínio](#-modelo-de-domínio)
- [Regras de negócio](#-regras-de-negócio)
- [Correções após a entrega](#-correções-após-a-entrega)
- [Estrutura do repositório](#-estrutura-do-repositório)
- [Documentação](#-documentação)
- [Roadmap](#-roadmap)
- [Como contribuir](#-como-contribuir)
- [Equipe](#-equipe)

---

## 🏥 Sobre o projeto

**Vitalis** é o sistema de informação de um hospital de médio porte: cadastro de pacientes e profissionais, agendamento de consultas, controle de internações e ocupação de quartos, e o histórico médico que amarra tudo isso.

O projeto é o trabalho prático da disciplina **Programação Modular** do curso de Bacharelado em Engenharia de Software da **PUC Minas**. O foco não é entregar telas bonitas: é entregar um sistema cuja estrutura interna se sustente: módulos com fronteiras claras, responsabilidades que não vazam de uma camada para outra e regras de negócio que moram em um único lugar.

> **Sprint 3 concluída.** O sistema está integrado de ponta a ponta: o front-end chama a API REST, e a API grava no banco H2 em arquivo. Esta sprint trouxe o controle de disponibilidade (profissional, paciente e sala cirúrgica), a compatibilidade entre especialidade e profissional, o controle de vagas e o histórico de internações, filtros e indicadores gerenciais com interfaces funcionais, três exceções personalizadas e 151 testes JUnit. Depois da entrega, uma revisão contra os enunciados levou às [correções após a entrega](#-correções-após-a-entrega): hoje são 232 testes, e todas as telas leem e gravam pela API. Veja [como executar](#-como-executar).

---

## 📦 Entregas por sprint

O estado do repositório em cada prazo está marcado com uma tag do git.

| Sprint | O que o enunciado pede | Onde está | Estado entregue |
|---|---|---|---|
| **1** | Telas sem funcionalidade, diagrama de classes e cartões CRC | [frontend](frontend), [diagrama da Sprint 1](https://github.com/GustavoAlbuquerquee/vitalis/blob/sprint-1/docs/diagrama-de-classes.md), [cartões CRC](docs/sprint-1/cartoes-crc.md) | [`sprint-1`](https://github.com/GustavoAlbuquerquee/vitalis/tree/sprint-1), 05/10/2026 |
| **2** | Diagrama atualizado, classes de domínio, endpoints `/pacientes`, `/profissionais`, `/consultas`, `/internacoes` e `/quartos` e regras de negócio | [diagrama de classes](docs/diagrama-de-classes.md), [módulos](modulos), [API](docs/api.md), [regras](docs/regras-de-negocio.md) | [`sprint-2`](https://github.com/GustavoAlbuquerquee/vitalis/tree/sprint-2), 09/11/2026 |
| **3** | Disponibilidade, internações, filtros e indicadores com interfaces funcionais, exceções personalizadas, testes JUnit e integração entre front-end, API e banco | [regras](docs/regras-de-negocio.md), [testes](src/test), [front-end](frontend) | [`sprint-3`](https://github.com/GustavoAlbuquerquee/vitalis/tree/sprint-3), 06/12/2026 |

---

## ▶️ Como executar

Requisitos: JDK 8 ou superior, Maven 3 e Node.js 18 ou superior.

```bash
# API (porta 8080). O banco fica em ./data/vitalis e é criado na primeira execução.
mvn spring-boot:run

# Front-end (porta 5173), em outro terminal. As chamadas a /api vão para a porta 8080.
cd frontend
npm install
npm run dev

# Testes
mvn test
```

Na primeira execução, a API cadastra dados de exemplo (pacientes, profissionais e quartos) para a demonstração. Todas as telas do front-end leem e gravam pela API, e as rotas estão em [docs/api.md](docs/api.md).

---

## 🖥 Telas

Todas as telas leem e gravam pela API. Mais capturas em [docs/telas](docs/telas).

| Painel | Detalhe da consulta |
|---|---|
| ![Painel](docs/telas/01-painel.png) | ![Detalhe da consulta com as transições válidas](docs/telas/04-detalhe-consulta.png) |
| **Quarto fora da regra do tipo (422)** | **Internações** |
| ![Cadastro de quarto recusado pela regra do tipo](docs/telas/08-quarto-capacidade-422.png) | ![Internações](docs/telas/05-internacoes.png) |

---

## 🩺 O problema

Um hospital de médio porte mantém seus registros no papel. O resultado é previsível:

| Sintoma | Custo real |
|---|---|
| Prontuários em fichário | Ninguém acha o histórico do paciente na hora do atendimento |
| Agenda em caderno | Dois pacientes marcados com o mesmo médico no mesmo horário |
| Ocupação de quartos no quadro branco | Paciente internado em quarto que já estava cheio |
| Nenhum dado consolidado | A administração decide no achismo |

O Vitalis ataca cada um desses pontos com uma regra de negócio explícita e verificável, não com um campo de texto livre.

---

## 🏗 Arquitetura

O sistema é **modular por domínio** e, dentro de cada módulo, **estratificado em camadas**. Um módulo nunca alcança o banco de outro módulo: a conversa acontece pela camada de serviço.

```mermaid
flowchart TB
    Cliente["Cliente HTTP"]

    subgraph Modulo["Módulo (ex.: consultas)"]
        direction TB
        C["Controller<br/>expõe a API REST"]
        S["Service<br/>regras de negócio"]
        R["Repository<br/>acesso a dados"]
        M["Model<br/>entidades do domínio"]
    end

    BD[("Banco de dados")]

    Cliente -->|JSON| C
    C -->|DTO| S
    S -->|entidade| R
    R --> BD
    S -.->|usa| M
    R -.->|retorna| M
```

**A regra de ouro:** cada camada só conhece a camada imediatamente abaixo.

| Camada | Faz | Nunca faz |
|---|---|---|
| **Controller** | Recebe a requisição, valida o formato, devolve o status HTTP | Regra de negócio, acesso ao banco |
| **Service** | Aplica as regras, orquestra, controla a transação | Saber que existe HTTP |
| **Repository** | Busca e grava dados | Decidir se a operação é permitida |
| **Model** | Guarda estado e comportamento do domínio | Conhecer framework ou banco |

Essa separação é o que permite trocar o banco de dados sem reescrever uma linha de regra de negócio, e testar as regras sem subir servidor nenhum.

---

## 🧩 Os módulos

Nove módulos, cada um dono de um pedaço do hospital.

```mermaid
flowchart LR
    PAC["pacientes"]
    PRO["profissionais"]
    CON["consultas"]
    CIR["procedimentos"]
    INT["internacoes"]
    QUA["quartos"]
    HIS["historico"]
    IND["indicadores"]
    COM["comum"]

    PRO --> PAC
    CON --> PAC
    CON --> PRO
    CIR --> PAC
    CIR --> PRO
    INT --> PAC
    INT --> PRO
    INT --> QUA
    HIS --> PAC
    IND --> CON
    IND --> HIS
    IND --> QUA

    PAC --> COM
    PRO --> COM
    CON --> COM
    CIR --> COM
    INT --> COM
    QUA --> COM
    HIS --> COM
    IND --> COM
```

| Módulo | Responsabilidade | Depende de |
|---|---|---|
| [`comum`](modulos/comum) | Base de atendimentos, agenda compartilhada, exceções, respostas de erro e validações | nenhum |
| [`pacientes`](modulos/pacientes) | Cadastro de pacientes, endereço, dados de contato | `comum` |
| [`profissionais`](modulos/profissionais) | Cadastro de profissionais, especialidades, janelas de disponibilidade e encaminhamentos | `comum`, `pacientes` |
| [`consultas`](modulos/consultas) | Agendamento, confirmação, atendimento e cancelamento de consultas; fila de emergência | `comum`, `pacientes`, `profissionais` |
| [`internacoes`](modulos/internacoes) | Entrada, transferência, alta e cancelamento de internações | `comum`, `pacientes`, `profissionais`, `quartos` |
| [`quartos`](modulos/quartos) | Leitos, andares, capacidade por tipo, situação de ocupação e desativação | `comum` |
| [`historico`](modulos/historico) | Histórico de atendimentos do paciente, montado a partir da agenda | `comum`, `pacientes` |
| [`procedimentos`](modulos/procedimentos) | Procedimentos cirúrgicos, sala reservada e duração | `comum`, `pacientes`, `profissionais` |
| [`indicadores`](modulos/indicadores) | Indicadores gerenciais: consultas no período, atendimentos por modalidade e por profissional, ocupação dos quartos | `comum`, `consultas`, `historico`, `quartos` |

**Sem dependência cíclica.** O grafo acima é acíclico por construção: se um módulo precisa "voltar", a lógica está no módulo errado.

---

## 📐 Modelo de domínio

```mermaid
%%{init: {"htmlLabels": false}}%%
classDiagram
    direction TB
    class Pessoa {
        <<abstract>>
        -String nome
        -String telefone
        -String email
        -boolean ativo
        +getIdentificacaoPrincipal()* String
    }
    class Paciente {
        -String cpf
        -LocalDate dataNascimento
        -Endereco endereco
        +getIdade() int
    }
    class ProfissionalSaude {
        <<abstract>>
        -String registroProfissional
        -List~Disponibilidade~ disponibilidades
        +atuaNaArea(Especialidade area) boolean
    }
    class Atendimento~P, R~ {
        <<abstract>>
        -P paciente
        -R profissional
        +getInicio()* LocalDateTime
        +getFim()* LocalDateTime
        +validarCondicoes()* void
        +conflitaCom(Atendimento outro) boolean
    }
    class Consulta {
        <<abstract>>
        -String motivo
        -StatusConsulta status
    }
    class ProcedimentoCirurgico {
        -String salaCirurgica
        -StatusProcedimento status
    }
    class Internacao {
        -Long quartoId
        -LocalDateTime dataEntrada
        -StatusInternacao status
    }
    class Quarto {
        -String numero
        -int capacidadeMaxima
        -TipoQuarto tipo
        -boolean ativo
        +getSituacao() SituacaoQuarto
        +estaDisponivel() boolean
    }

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

    Atendimento "0..*" --> "1" Pessoa : paciente
    Atendimento "0..*" --> "1" Pessoa : profissional
    Internacao "0..*" ..> "1" Quarto : quartoId
```

`Atendimento` é abstrata e genérica: fica em `comum` sem depender de pacientes
nem de profissionais, e cada subclasse fixa os tipos (o procedimento só aceita
`Cirurgiao`). Consultas agendadas e procedimentos ocupam a agenda horária comum;
emergências e internações herdam a base, mas não ocupam horário de agenda.

O diagrama de classes e as regras de negócio estão em
**[docs/diagrama-de-classes.md](docs/diagrama-de-classes.md)**, com a versão
renderizada em [docs/diagramas/diagrama-classes.html](docs/diagramas/diagrama-classes.html).

---

## ⚖️ Regras de negócio

| # | Regra | Onde vive |
|---|---|---|
| **RN1** | Um paciente pode ter várias consultas e internações ao longo do tempo | `pacientes` |
| **RN2** | Toda consulta tem um paciente e um profissional responsável | `consultas` |
| **RN3** | Um profissional não pode ter dois atendimentos agendados no mesmo horário | `consultas` · `procedimentos` |
| **RN4** | Toda internação tem um paciente e um quarto disponível | `internacoes` |
| **RN5** | Um quarto nunca ultrapassa sua capacidade máxima | `quartos` |
| **RN6** | O histórico de consultas e internações é preservado | `historico` |
| **RN7** | Toda operação respeita disponibilidade de recursos e integridade dos dados | todos |
| **RN8** | A categoria do profissional define seus dados e responsabilidades | `profissionais` |
| **RN9** | Um procedimento só pode ser concluído depois de iniciado | `procedimentos` |
| **RN10** | Ocupação e situação do quarto refletem o estado real | `quartos` · `internacoes` |
| **RN11** | Atendimento especializado só com profissional da mesma especialidade | `consultas` |
| **RN12** | Procedimento cirúrgico só com cirurgião ativo | `procedimentos` |
| **RN13** | Um paciente não pode ter dois atendimentos simultâneos | `comum` (`AgendaService`) |
| **RN14** | Uma sala cirúrgica não recebe dois procedimentos no mesmo período | `procedimentos` |
| **RN15** | Internação respeita as vagas, a alta libera o leito e o histórico fica guardado | `internacoes` · `quartos` |
| **RN16** | A capacidade do quarto respeita a faixa de leitos do seu tipo | `quartos` |
| **RN17** | Quarto com internação ativa não é editado nem desativado | `quartos` |
| **RN18** | Um paciente tem no máximo uma emergência aberta | `consultas` |
| **RN19** | Cancelar uma internação ativa libera a vaga e preserva o registro | `internacoes` |
| **RN20** | Profissional desativado não recebe novos atendimentos | `profissionais` |
| **RN21** | Encaminhamento só para paciente cadastrado | `profissionais` · `pacientes` |
| **RN22** | Paciente com internação ativa não é desativado | `pacientes` · `internacoes` |

As regras a partir da Sprint 3 lançam exceções personalizadas, entre elas `AtendimentoIndisponivelException` (409), `ProfissionalIncompativelException` (422), `QuartoSemVagasException` (409), `TipoQuartoIncompativelException` (422), `QuartoOcupadoException` (409) e `PacienteComInternacaoAtivaException` (409).

Nenhuma dessas regras é opcional e nenhuma é implementada duas vezes. Detalhamento completo em [docs/regras-de-negocio.md](docs/regras-de-negocio.md).

---

## 🛠 Correções após a entrega

Depois das três entregas, revisamos cada enunciado item por item contra o repositório e encontramos lacunas. As correções abaixo foram feitas em 07/12/2026, depois dos prazos, e estão nos commits da branch `correcoes-pos-entrega`. O estado entregue em cada sprint continua disponível nas tags `sprint-1`, `sprint-2` e `sprint-3` (veja [Entregas por sprint](#-entregas-por-sprint)).

| Sprint | Lacuna encontrada | Correção |
|---|---|---|
| 1 | Os cartões CRC, feitos em 05/10, não estavam no repositório | [docs/sprint-1/cartoes-crc.md](docs/sprint-1/cartoes-crc.md), com o .docx original |
| 2 | O tipo de quarto não tinha regra (o ADR 0008 o tratava como informativo) | Faixa de leitos por tipo no próprio enum `TipoQuarto`, com `TipoQuartoIncompativelException` (RN16, [ADR 0010](docs/decisoes)) |
| 2 | A busca de profissionais por área não considerava a disponibilidade | `GET /profissionais/disponiveis`, que combina especialidade, janela de atendimento e agenda livre com `Predicate` |
| 2 | Faltavam operações nos endpoints | Edição e desativação de quarto, desativação de profissional e cancelamento de internação (RN17, RN19 e RN20) |
| 2 | O diagrama de classes divergia do código | Todos os diagramas refeitos a partir do código e validados ([docs/diagrama-de-classes.md](docs/diagrama-de-classes.md)) |
| 3 | Parte das telas usava dados de exemplo e não gravava | Todas as telas ligadas à API, com as transições de consulta (confirmar, iniciar, concluir, cancelar e registrar falta) |
| 3 | O mesmo paciente podia ter duas emergências abertas | Recusa com `AtendimentoIndisponivelException` (RN18) |
| 3 | Paciente internado podia ser desativado | Recusa com `PacienteComInternacaoAtivaException` (RN22) |
| 3 | Ajustes vistos ao ligar o front à API | Endereço completo com CEP na resposta do paciente, listagem de pacientes desativados, fim nulo na internação ativa, PUT de profissional sem reativação acidental e mensagens de conflito específicas |
| 3 | Documentação com status HTTP e contagens desatualizados | `docs/api.md`, `docs/regras-de-negocio.md` e este README corrigidos |

---

## 📁 Estrutura do repositório

```
vitalis/
├── modulos/                  # um diretório por domínio, cada um com suas camadas
│   ├── comum/
│   ├── pacientes/
│   │   ├── controller/       # API REST do módulo
│   │   ├── service/          # regras de negócio
│   │   ├── repository/       # acesso a dados
│   │   ├── model/            # entidades do domínio
│   │   └── dto/              # contratos de entrada e saída
│   ├── profissionais/
│   ├── consultas/
│   ├── internacoes/
│   ├── quartos/
│   ├── historico/
│   ├── procedimentos/
│   └── indicadores/
│
├── docs/                     # a documentação que sustenta as decisões
│   ├── arquitetura.md
│   ├── requisitos.md
│   ├── regras-de-negocio.md
│   ├── modelo-de-dados.md
│   ├── api.md
│   ├── glossario.md
│   ├── diagrama-de-classes.md
│   ├── diagramas/            # fontes Mermaid, PlantUML e a versão renderizada
│   ├── decisoes/             # ADRs: por que cada escolha foi feita
│   ├── sprint-1/             # cartões CRC da modelagem
│   └── telas/                # capturas das telas integradas à API
│
├── frontend/                 # interface web: React + TypeScript + CSS Modules
│   └── src/modulos/          # uma pasta por módulo, espelhando modulos/
│
├── src/test/                 # testes JUnit: regras, serviços, API e persistência
│
└── .github/                  # templates de issue e pull request
```

Cada diretório de módulo tem seu próprio `README.md` com responsabilidade, entidades, regras que implementa e endpoints previstos.

---

## 📚 Documentação

| Documento | O que responde |
|---|---|
| [Arquitetura](docs/arquitetura.md) | Como o sistema é dividido e por quê |
| [Requisitos](docs/requisitos.md) | O que o sistema precisa fazer |
| [Regras de negócio](docs/regras-de-negocio.md) | As 22 regras (RN1 a RN22), detalhadas e rastreadas |
| [Diagrama de classes](docs/diagrama-de-classes.md) | Domínio, camadas, exceções, máquinas de estado e persistência |
| [Cartões CRC](docs/sprint-1/cartoes-crc.md) | Classes, responsabilidades e colaborações da modelagem da Sprint 1 |
| [Modelo de dados](docs/modelo-de-dados.md) | Como o domínio vira tabelas ou documentos |
| [API](docs/api.md) | Os endpoints, recurso por recurso |
| [Glossário](docs/glossario.md) | O vocabulário do hospital, sem ambiguidade |
| [Design system](docs/design-system.md) | Tokens, componentes e regras da interface |
| [Front-end](frontend/README.md) | Como rodar a interface e como ela se liga à API |
| [Decisões (ADRs)](docs/decisoes) | Toda escolha arquitetural registrada |

---

## 🗺 Roadmap

- [x] **Etapa 1: Modelagem.** Domínio, diagrama de classes, regras de negócio, estrutura modular
- [x] **Interface.** Design system e todas as telas ([frontend](frontend))
- [x] **Etapa 2: Camadas.** Model e Repository implementados, testes unitários do domínio
- [x] **Etapa 3: API REST.** Controllers, DTOs, validação de entrada, tratamento de exceções
- [x] **Etapa 4: Persistência.** Banco H2 em arquivo, testes de persistência ([ADR 0009](docs/decisoes/0009-persistencia-h2-com-registros.md))
- [x] **Etapa 5: Fechamento (Sprint 3).** Regras de disponibilidade e internação, filtros e indicadores com interfaces funcionais, exceções personalizadas, 151 testes e integração com o front-end
- [x] **Correções após a entrega (07/12/2026).** Regras por tipo de quarto, novos endpoints, todas as telas ligadas à API, diagramas refeitos a partir do código e 232 testes

---

## 🤝 Como contribuir

O fluxo do time está em [CONTRIBUTING.md](CONTRIBUTING.md). O resumo:

1. Abra uma issue descrevendo o que vai fazer
2. Crie um branch a partir de `main`, por exemplo `feat/agendamento-de-consulta`
3. Commits no padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/), por exemplo `feat(consultas): valida conflito de horário`
4. Abra o pull request usando o template e marque alguém para revisar
5. Merge só depois de uma aprovação

**Uma regra que não se quebra:** mudança de regra de negócio vem acompanhada da atualização em [docs/regras-de-negocio.md](docs/regras-de-negocio.md). Documentação desatualizada é pior que documentação nenhuma.

---

## 👥 Equipe

| Integrante | GitHub |
|---|---|
| Gustavo Albuquerque Lourenço Mattos de Castro | [@GustavoAlbuquerquee](https://github.com/GustavoAlbuquerquee) |
| Armando Schoenstatt Rodrigues e Moreira | [@Armando-Schoenstatt](https://github.com/Armando-Schoenstatt) |
| Enzo Fernandes Alcantara | [@enzofernandesnz](https://github.com/enzofernandesnz) |

---

## 📄 Licença

Distribuído sob a licença MIT. Veja [LICENSE](LICENSE).

<div align="center">

**PUC Minas** · Bacharelado em Engenharia de Software · Programação Modular

</div>
