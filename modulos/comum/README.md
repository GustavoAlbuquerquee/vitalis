# Módulo `comum`

Tudo que mais de um módulo precisa e que não pertence a nenhum domínio específico.

## Responsabilidade

Fornecer a base compartilhada: hierarquia de exceções, formato padrão de resposta de erro, validações reutilizáveis e tipos de apoio.

## O que mora aqui

| Item | Papel |
|---|---|
| `HospitalException` | Raiz de todas as exceções do sistema — carrega código e status HTTP |
| `RegraDeNegocioException` | Base das violações de regra (RN1–RN7) |
| `RecursoNaoEncontradoException` | ID inexistente em qualquer módulo |
| `DadosInvalidosException` | Falha de validação de campos |
| `ErroResponse` | Formato único de erro devolvido pela API |
| `GlobalExceptionHandler` | Converte exceção em resposta HTTP, em um só lugar |
| `AgendaService` | Agenda compartilhada: conflitos entre atendimentos e `profissionalLivre(id, inicio, fim)` |
| `Endereco` | Objeto de valor reutilizável |
| `UF` | Enumeração das unidades federativas |

## Hierarquia de exceções

```mermaid
classDiagram
    class HospitalException {
        <<abstract>>
        #String codigo
        #HttpStatus status
    }
    class RegraDeNegocioException {
        <<abstract>>
    }
    HospitalException <|-- RecursoNaoEncontradoException
    HospitalException <|-- RegraDeNegocioException
    HospitalException <|-- DadosInvalidosException
    RegraDeNegocioException <|-- AtendimentoIndisponivelException
    RegraDeNegocioException <|-- ProfissionalIncompativelException
    RegraDeNegocioException <|-- QuartoIndisponivelException
    RegraDeNegocioException <|-- QuartoSemVagasException
    RegraDeNegocioException <|-- PacienteJaInternadoException
    RegraDeNegocioException <|-- TransicaoInvalidaException
    RegraDeNegocioException <|-- TipoQuartoIncompativelException
    RegraDeNegocioException <|-- QuartoOcupadoException
```

As regras de negócio, incluindo `TransicaoInvalidaException` e `QuartoOcupadoException`, retornam `409 Conflict`. `DadosInvalidosException` retorna `400`
e `RecursoNaoEncontradoException` retorna `404`. `ProfissionalIncompativelException`,
`TipoQuartoIncompativelException` e `AltaInvalidaException` retornam `422`.

## Dependências

**Nenhuma.** Este módulo não conhece nenhum outro.

> Se algo aqui precisar importar `pacientes`, `consultas` ou qualquer outro módulo, aquilo não é comum — é do domínio que está tentando puxá-lo para cá.

## O que **não** pertence aqui

- Regra de negócio de um domínio específico
- Entidade que só um módulo usa
- Utilitário criado "porque um dia alguém vai precisar"
