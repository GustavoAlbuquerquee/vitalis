package br.pucminas.vitalis.historico.dto;

import br.pucminas.vitalis.comum.model.Atendimento;

import java.time.LocalDateTime;

public class AtendimentoResumo {

    private final Long id;
    private final String modalidade;
    private final String situacao;
    private final Long pacienteId;
    private final String pacienteNome;
    private final Long profissionalId;
    private final String profissionalNome;
    private final LocalDateTime inicio;
    private final LocalDateTime fim;
    private final String localReservado;

    public AtendimentoResumo(Atendimento<?, ?> atendimento) {
        this.id = atendimento.getId();
        this.modalidade = atendimento.getModalidadeAtendimento();
        this.situacao = atendimento.getSituacaoAtendimento();
        this.pacienteId = atendimento.getPaciente().getId();
        this.pacienteNome = atendimento.getPaciente().getNome();
        this.profissionalId = atendimento.getProfissional().getId();
        this.profissionalNome = atendimento.getProfissional().getNome();
        this.inicio = atendimento.getInicio();
        this.fim = LocalDateTime.MAX.equals(atendimento.getFim()) ? null : atendimento.getFim();
        this.localReservado = atendimento.getLocalReservado();
    }

    public Long getId() { return id; }
    public String getModalidade() { return modalidade; }
    public String getSituacao() { return situacao; }
    public Long getPacienteId() { return pacienteId; }
    public String getPacienteNome() { return pacienteNome; }
    public Long getProfissionalId() { return profissionalId; }
    public String getProfissionalNome() { return profissionalNome; }
    public LocalDateTime getInicio() { return inicio; }
    public LocalDateTime getFim() { return fim; }
    public String getLocalReservado() { return localReservado; }
}
