# ADR 0009: Persistência em H2 com registros separados do modelo

**Status:** aceita
**Data:** 2026-12-05

## Contexto

A Sprint 3 exige que tudo o que o usuário faz no front-end seja processado pela
API e persistido no banco escolhido pelo grupo. O ADR 0002 propôs PostgreSQL,
mas a decisão do time não foi registrada e a entrega precisa rodar em qualquer
máquina da banca sem instalar servidor de banco. Além disso, o modelo de
domínio usa campos finais, construtores que validam invariantes e transições de
estado controladas (`Transicoes`, `Quarto.ocupar`, `Internacao.registrarAlta`);
anotar essas classes com JPA obrigaria a abrir construtores vazios e setters
que contornam as regras.

## Alternativas consideradas

| Alternativa | Por que não |
|---|---|
| PostgreSQL em servidor | Exige instalação e credenciais na máquina de quem avalia |
| Anotar as entidades de domínio com JPA | Construtor vazio e setters quebrariam as invariantes; o `model` passaria a conhecer o framework |
| Continuar em memória | Não atende o requisito de persistência da Sprint 3 |

## Decisão

- Banco **H2 em arquivo** (`jdbc:h2:file:./data/vitalis`) com Spring Data JPA,
  compatível com Java 8 e Spring Boot 2.7. O esquema é criado e atualizado pelo
  Hibernate (`ddl-auto=update`). Nos testes, cada contexto usa um H2 em memória
  com nome único (`src/test/resources/config/application.properties`).
- Cada módulo tem um **registro** JPA no pacote `repository`
  (`PacienteRegistro`, `ProfissionalRegistro`, `QuartoRegistro`,
  `ConsultaRegistro`, `InternacaoRegistro`, `ProcedimentoRegistro`) e um
  repositório Spring Data que também implementa `comum.repository.Armazem`.
- Os serviços continuam operando sobre o modelo de domínio. Toda operação que
  altera estado grava o registro correspondente. Ao iniciar, o serviço lê os
  registros e **reconstrói o estado reproduzindo as transições do próprio
  modelo** (confirmar, iniciar, concluir, registrar alta, ocupar o quarto), de
  modo que um dado inconsistente no banco é recusado pelas mesmas regras.
- Sem Spring (testes unitários), os serviços usam `Armazem.volatil()`.

## Consequências

- O `model` segue sem dependência de framework, como exige o ADR 0001.
- Restrições de integridade no banco: `cpf`, `registro_profissional` e `numero`
  do quarto são únicos; índices em `consulta(profissional_id, inicio)`,
  `consulta(paciente_id, inicio)`, `internacao(quarto_id, status)`,
  `internacao(paciente_id, status)` e
  `procedimento_cirurgico(sala_cirurgica, data_hora_prevista)`.
- As referências entre módulos são colunas de identificador, sem chave
  estrangeira declarada entre tabelas de módulos diferentes, para preservar a
  fronteira dos módulos.
- A gravação acontece depois da mudança em memória e fora de uma transação
  única entre módulos. Uma falha de banco no meio de uma operação composta
  (como a transferência) pode deixar memória e banco divergentes até o próximo
  reinício.
- Trocar H2 por PostgreSQL exige apenas a dependência do driver e a URL em
  `application.properties`.
