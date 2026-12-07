# Módulo `profissionais`

Quem atende.

## Responsabilidade

Manter o cadastro dos profissionais da saúde e as janelas de horário em que cada um atende. É a fonte da verdade sobre **quem pode atender e quando** — os módulos de consulta e internação consultam este módulo antes de marcar qualquer coisa.

## Entidades

| Entidade | Atributos principais |
|---|---|
| `ProfissionalSaude` (abstrata, herda de `Pessoa`) | `nome`, `registroProfissional`, `telefone`, `email`, `ativo` |
| `ClinicoGeral` | Consultas de rotina e encaminhamentos |
| `Especialista` | `especialidade`; atende apenas na própria área |
| `Cirurgiao` | `areaCirurgica`; responsável por procedimentos cirúrgicos |
| `Disponibilidade` | `diaSemana`, `horaInicio`, `horaFim` |
| `Especialidade` *(enumeração)* | `CLINICA_GERAL`, `CARDIOLOGIA`, `PEDIATRIA`, `ORTOPEDIA`, … |
| `DiaSemana` *(enumeração)* | `SEGUNDA` … `DOMINGO` |

As três categorias compartilham identidade e contato pela superclasse. A
especialidade não fica na superclasse: clínicos gerais e cirurgiões têm dados
próprios. O registro profissional é único, sem diferenciar pontuação ou caixa.

A relação com `Disponibilidade` é de **composição**: a janela de horário não existe sem o profissional. Apagou o profissional, apagou a agenda dele.
Na API o profissional não é apagado: `DELETE /profissionais/{id}` só o desativa
e preserva janelas, encaminhamentos e atendimentos.

`atuaNaArea(Especialidade)` responde, por polimorfismo, se o profissional atende
na área: o clínico geral em `CLINICA_GERAL`, o especialista na própria
especialidade e o cirurgião em nenhuma delas.

## Regras que este módulo garante

| # | Regra |
|---|---|
| — | O registro profissional é único |
| — | Duas janelas de disponibilidade do mesmo profissional não podem se sobrepor no mesmo dia |
| — | `estaDisponivelEm(inicio, fim)` responde se o intervalo cabe em alguma janela ativa |
| — | Janelas não se sobrepõem no mesmo dia |
| — | Clínico geral pode registrar encaminhamentos para especialidade |
| **RN20** | Profissional desativado não recebe consultas nem procedimentos e não aparece entre os disponíveis |
| **RN21** | O encaminhamento exige paciente cadastrado (`404` caso contrário) |

### Profissionais disponíveis

`GET /profissionais/disponiveis?especialidade=&inicio=&fim=` fica em
`ProfissionalDisponivelService`, separado do cadastro para não criar ciclo
entre o cadastro e a agenda compartilhada. O critério é uma composição de
`Predicate`:

```
ATIVO.and(naArea(especialidade))
     .and(atendeEm(inicio, fim))
     .and(livreNaAgenda(inicio, fim))
```

`atendeEm` usa `estaDisponivelEm` e `livreNaAgenda` usa
`AgendaService.profissionalLivre`. O resultado vem ordenado por nome.

> A **RN3** (dois atendimentos agendados no mesmo horário) é verificada pelos módulos [`consultas`](../consultas) e [`procedimentos`](../procedimentos) por meio da agenda compartilhada. Este módulo diz *quando o profissional atende*; os outros dizem *o que já está marcado*.

## Endpoints

| Método | Rota | O que faz |
|---|---|---|
| `POST` | `/profissionais` | Cadastra um profissional |
| `GET` | `/profissionais/{id}` | Busca por identificador |
| `GET` | `/profissionais?especialidade=&tipo=` | Lista, com filtros por especialidade e categoria |
| `GET` | `/profissionais/disponiveis?especialidade=&inicio=&fim=` | Profissionais ativos da área, com janela e agenda livres no período |
| `PUT` | `/profissionais/{id}` | Atualiza o cadastro; sem o campo `ativo`, mantém a situação atual |
| `DELETE` | `/profissionais/{id}` | Desativa o profissional (desativação lógica) |
| `POST` | `/profissionais/{id}/disponibilidades` | Define uma janela de atendimento |
| `POST` | `/profissionais/{id}/encaminhamentos` | Registra encaminhamento de paciente pelo clínico geral |
| `GET` | `/profissionais/{id}/encaminhamentos` | Consulta os encaminhamentos |
| `GET` | `/profissionais/{id}/agenda?data=` | Agenda do dia |

## Dependências

`pacientes` (o encaminhamento confere se o paciente existe) · `comum`

## O que **não** pertence aqui

- Marcar consulta — é do módulo [`consultas`](../consultas)
- Registrar internação — é do módulo [`internacoes`](../internacoes)
