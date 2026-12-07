# Cartões CRC

Vitalis: Sistema de Informação Hospitalar. Cartões CRC (Classe, Responsabilidade, Colaboração) da modelagem da Sprint 1, um para cada classe de domínio do [diagrama de classes da Sprint 1](https://github.com/GustavoAlbuquerquee/vitalis/blob/sprint-1/docs/diagrama-de-classes.md), organizados por caso de uso.

Equipe: Gustavo Albuquerque Lourenço Mattos de Castro, Armando Schoenstatt Rodrigues e Moreira e Enzo Fernandes Alcantara.

Os cartões foram elaborados em 05/10/2026, no modelo fornecido pelo professor, e adicionados ao repositório em 07/12/2026. O documento original está em [cartoes-crc.docx](cartoes-crc.docx).

## Caso de uso: Cadastrar Paciente

A recepção cadastra o paciente com CPF, data de nascimento, contato e endereço (RF1). Um paciente pode ter várias consultas e internações ao longo do tempo e nunca é apagado: é desativado (RN1).

### Pessoa

| Responsabilidades | Colaborações |
|---|---|
| Conhecer seu nome | Nenhuma |
| Conhecer seu telefone e e-mail |  |
| Saber se está ativa no cadastro |  |
| Informar sua identificação principal (CPF ou registro profissional, conforme a subclasse) |  |
| Validar seus dados de contato |  |

### Paciente

| Responsabilidades | Colaborações |
|---|---|
| Conhecer seu CPF | Endereco |
| Conhecer sua data de nascimento | Consulta |
| Conhecer seu endereço | Internacao |
| Calcular sua idade |  |
| Saber se está internado |  |
| Manter suas consultas e internações ao longo do tempo (RN1) |  |
| Informar o CPF como identificação principal |  |

### Endereco

| Responsabilidades | Colaborações |
|---|---|
| Conhecer seu logradouro, número e complemento | Nenhuma |
| Conhecer seu bairro, cidade e UF |  |
| Conhecer seu CEP |  |
| Montar o endereço formatado para exibição |  |

## Caso de uso: Cadastrar Profissional e Disponibilidade

O profissional da saúde é cadastrado com registro no conselho e especialidade (RF2) e define as janelas de horário em que atende em cada dia da semana (RF7).

### ProfissionalSaude

| Responsabilidades | Colaborações |
|---|---|
| Conhecer seu registro profissional (CRM, COREN, CREFITO) | Disponibilidade |
| Conhecer sua especialidade | Atendimento |
| Conhecer suas janelas de disponibilidade | RegistroClinico |
| Dizer se está disponível em um intervalo de horário |  |
| Verificar se um novo atendimento conflita com sua agenda (RN3) |  |
| Montar sua agenda do dia |  |
| Informar o registro profissional como identificação principal |  |

### Disponibilidade

| Responsabilidades | Colaborações |
|---|---|
| Conhecer o dia da semana | ProfissionalSaude |
| Conhecer a hora de início e a hora de fim |  |
| Saber se está ativa |  |
| Dizer se cobre um determinado momento |  |
| Dizer se se sobrepõe a outra janela do mesmo profissional |  |

## Caso de uso: Agendar Consulta

A recepção agenda uma consulta para um paciente com um profissional responsável (RN2), dentro da disponibilidade do profissional e sem conflito com outro atendimento dele (RN3).

### Atendimento

| Responsabilidades | Colaborações |
|---|---|
| Conhecer o paciente atendido (RN2) | Paciente |
| Conhecer o profissional responsável (RN2) | ProfissionalSaude |
| Conhecer suas observações | RegistroClinico |
| Informar seu horário de início e de fim |  |
| Detectar conflito de horário com outro atendimento, seja consulta ou internação (RN3) |  |
| Dizer se está ativo |  |
| Gerar um resumo para o histórico médico |  |

### Consulta

| Responsabilidades | Colaborações |
|---|---|
| Conhecer sua data, horário e duração | Paciente |
| Conhecer o motivo da consulta | ProfissionalSaude |
| Conhecer as observações médicas |  |
| Conhecer seu status (agendada, realizada, cancelada, não compareceu) |  |
| Agendar-se |  |
| Reagendar-se para nova data e horário |  |
| Registrar sua realização com as observações médicas |  |
| Cancelar-se sem ser apagada (RN6) |  |
| Calcular seu início e fim a partir da data, horário e duração |  |

## Caso de uso: Internar Paciente

O paciente é internado em um quarto com vaga, sob responsabilidade de um profissional (RN4). O quarto nunca ultrapassa sua capacidade (RN5), e a alta encerra a internação sem apagá-la, liberando a vaga.

### Internacao

| Responsabilidades | Colaborações |
|---|---|
| Conhecer o quarto ocupado | Quarto |
| Conhecer sua data de entrada e a data prevista de alta | Paciente |
| Conhecer a data efetiva de alta | ProfissionalSaude |
| Conhecer o motivo da internação e seu status |  |
| Registrar a alta mantendo o registro no histórico (RN6) |  |
| Transferir o paciente para outro quarto |  |
| Calcular os dias de internação |  |
| Dizer se está ativa |  |

### Quarto

| Responsabilidades | Colaborações |
|---|---|
| Conhecer seu número, andar e tipo | Internacao |
| Conhecer sua capacidade máxima |  |
| Conhecer suas internações ativas |  |
| Calcular sua ocupação atual e as vagas disponíveis |  |
| Dizer se está disponível |  |
| Ocupar e liberar vagas sem exceder a capacidade (RN5) |  |
| Recalcular sua situação após cada ocupação ou liberação |  |

## Caso de uso: Registrar Informação Clínica

Durante uma consulta ou internação, o profissional registra anamnese, diagnóstico, prescrição, exame ou evolução. Cada registro guarda autor e data.

### RegistroClinico

| Responsabilidades | Colaborações |
|---|---|
| Conhecer o atendimento em que foi feito | Atendimento |
| Conhecer o profissional autor | ProfissionalSaude |
| Conhecer seu tipo (anamnese, diagnóstico, prescrição, exame ou evolução) |  |
| Conhecer sua descrição |  |
| Conhecer a data e hora do registro |  |

## Caso de uso: Consultar Histórico Médico

O profissional consulta o histórico consolidado do paciente (RF6). O histórico é derivado das consultas, internações e registros já gravados, e nada é apagado (RN6).

### HistoricoMedico

| Responsabilidades | Colaborações |
|---|---|
| Conhecer o paciente | Paciente |
| Reunir as consultas, internações e registros clínicos já gravados (RN6) | Consulta |
| Contar o total de consultas e de internações | Internacao |
| Informar o último atendimento | RegistroClinico |
| Filtrar os atendimentos por período |  |
