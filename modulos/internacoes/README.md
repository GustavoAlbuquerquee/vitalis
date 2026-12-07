# Módulo `internacoes`

O paciente que fica.

## Responsabilidade

Controlar a permanência do paciente no hospital: entrada, transferência entre quartos e alta. É o módulo que mais conversa com os outros — precisa de paciente, profissional responsável e quarto com vaga.

## Entidades

| Entidade | Atributos principais |
|---|---|
| `Internacao` (herda de `Atendimento<Paciente, ProfissionalSaude>`) | `quartoId`, `dataEntrada`, `dataPrevistaAlta`, `dataEfetivaAlta`, `motivo`, `status` |
| `StatusInternacao` *(enumeração)* | `ATIVA`, `ALTA_CONCEDIDA`, `TRANSFERIDA`, `CANCELADA` |

## Ciclo de vida

```mermaid
stateDiagram-v2
    [*] --> ATIVA: internar()
    ATIVA --> TRANSFERIDA: transferirPara(outroQuarto)
    ATIVA --> ALTA_CONCEDIDA: registrarAlta()
    ATIVA --> CANCELADA: cancelar()
    ALTA_CONCEDIDA --> [*]
    CANCELADA --> [*]
```

Uma transferência preserva o registro anterior como `TRANSFERIDA` e cria uma
nova internação ativa no quarto de destino, mantendo paciente e profissional.

## Regras que este módulo garante

| # | Regra | Como |
|---|---|---|
| **RN4** | Toda internação tem paciente e quarto disponível | Serviço consulta paciente, profissional e `Quarto.estaDisponivel()` |
| **RN5** | O quarto não ultrapassa a capacidade máxima | Pergunta ao módulo [`quartos`](../quartos) e chama `Quarto.ocupar()` |
| — | Um paciente não pode ter duas internações ativas ao mesmo tempo | `validarPacienteSemInternacaoAtiva()` |
| — | A data efetiva de alta nunca é anterior à data de entrada | `AltaInvalidaException` |
| **RN6** | A internação encerrada permanece no histórico | Status `ALTA_CONCEDIDA` em vez de exclusão |
| **RN19** | O cancelamento de uma internação ativa libera a vaga | `Internacao.cancelar()` e `Quarto.liberar()`; só `ATIVA` pode ser cancelada (`TransicaoInvalidaException`, `409`) |

### Cancelamento

`PATCH /internacoes/{id}/cancelamento` desfaz uma internação registrada por
engano. A internação passa a `CANCELADA`, guarda em `dataEfetivaAlta` o momento
do cancelamento (ou a `dataEntrada`, se a entrada estava no futuro) e o leito é
liberado. O registro continua no histórico. Ao reiniciar a API, a internação
cancelada é restaurada com `cancelar()` e não volta a ocupar o quarto.

### A transação da internação

Internar não é gravar um registro — são três coisas que precisam permanecer
consistentes:

1. A internação é criada com status `ATIVA`
2. O quarto registra a ocupação
3. A situação do quarto é recalculada (`DISPONIVEL` → `OCUPADO` se lotou)

O serviço valida as condições antes de alterar quarto e internação e serializa
essas alterações em memória. Como os dados ainda são mantidos em memória e a
decisão de banco está pendente, a garantia atual vale dentro do processo; ao
adotar persistência, a operação deverá usar uma transação do banco.

## Endpoints

| Método | Rota | O que faz |
|---|---|---|
| `POST` | `/internacoes` | Interna um paciente |
| `GET` | `/internacoes/{id}` | Busca por identificador |
| `GET` | `/internacoes?status=ATIVA&quartoId=&pacienteId=` | Lista, tipicamente as ativas |
| `GET` | `/internacoes/historico?pacienteId=` | Entrada, saída e quarto de cada internação |
| `PATCH` | `/internacoes/{id}/alta` | Registra a alta e libera o leito |
| `PATCH` | `/internacoes/{id}/cancelamento` | Cancela a internação ativa e libera o leito |
| `PATCH` | `/internacoes/{id}/transferencia` | Move o paciente para outro quarto |

## Dependências

`pacientes` · `profissionais` · `quartos` · `comum`

## O que **não** pertence aqui

- Decidir se um quarto está disponível — quem responde isso é o módulo [`quartos`](../quartos)
- Consolidar o histórico do paciente — é do módulo [`historico`](../historico)
