package br.pucminas.vitalis.internacoes.model;

import br.pucminas.vitalis.comum.model.Atendimento;
import br.pucminas.vitalis.comum.service.AltaInvalidaException;
import br.pucminas.vitalis.comum.service.TransicaoInvalidaException;
import br.pucminas.vitalis.pacientes.model.Paciente;
import br.pucminas.vitalis.profissionais.model.ProfissionalSaude;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDate;
import java.time.LocalDateTime;

public class Internacao extends Atendimento<Paciente, ProfissionalSaude> {

    private Long quartoId;
    private final LocalDateTime dataEntrada;
    private final LocalDate dataPrevistaAlta;
    private LocalDateTime dataEfetivaAlta;
    private final String motivo;
    private StatusInternacao status;

    public Internacao(Long id, Paciente paciente, ProfissionalSaude profissional, Long quartoId,
                      LocalDateTime dataEntrada, LocalDate dataPrevistaAlta,
                      String motivo, String observacoes) {
        super(id, paciente, profissional, LocalDateTime.now());
        this.quartoId = quartoId;
        this.dataEntrada = dataEntrada;
        this.dataPrevistaAlta = dataPrevistaAlta;
        this.motivo = motivo;
        this.status = StatusInternacao.ATIVA;
        definirObservacoes(observacoes);
        validarCondicoes();
    }

    @Override
    public void validarCondicoes() {
        if (getPaciente().getId() == null || getProfissional().getId() == null || quartoId == null
                || dataEntrada == null || dataPrevistaAlta == null
                || motivo == null || motivo.trim().isEmpty()) {
            throw new IllegalArgumentException("Paciente, profissional, quarto, datas e motivo são obrigatórios");
        }
    }

    @Override
    public LocalDateTime getInicio() { return dataEntrada; }

    @Override
    @JsonIgnore
    public LocalDateTime getFim() {
        return dataEfetivaAlta == null ? LocalDateTime.MAX : dataEfetivaAlta;
    }

    @JsonProperty("fim")
    public LocalDateTime getFimEfetivo() {
        return dataEfetivaAlta;
    }

    @Override
    public boolean ocupaAgenda() { return false; }

    @Override
    public String getModalidadeAtendimento() { return "INTERNACAO"; }

    @Override
    public String getSituacaoAtendimento() { return status.name(); }

    public void registrarAlta(LocalDateTime dataEfetivaAlta) {
        if (status != StatusInternacao.ATIVA) {
            throw new TransicaoInvalidaException("Somente uma internação ativa pode receber alta");
        }
        if (dataEfetivaAlta == null || dataEfetivaAlta.isBefore(dataEntrada)) {
            throw new AltaInvalidaException("A data efetiva de alta não pode anteceder a entrada");
        }
        this.dataEfetivaAlta = dataEfetivaAlta;
        this.status = StatusInternacao.ALTA_CONCEDIDA;
    }

    public void registrarTransferencia(LocalDateTime dataTransferencia) {
        if (status != StatusInternacao.ATIVA) {
            throw new TransicaoInvalidaException("Somente uma internação ativa pode ser transferida");
        }
        if (dataTransferencia == null || dataTransferencia.isBefore(dataEntrada)) {
            throw new IllegalArgumentException("A data da transferência não pode anteceder a entrada");
        }
        dataEfetivaAlta = dataTransferencia;
        status = StatusInternacao.TRANSFERIDA;
    }

    public void cancelar(LocalDateTime momento) {
        if (status != StatusInternacao.ATIVA) {
            throw new TransicaoInvalidaException("Somente uma internação ativa pode ser cancelada");
        }
        if (momento == null) {
            throw new IllegalArgumentException("O momento do cancelamento é obrigatório");
        }
        dataEfetivaAlta = momento.isBefore(dataEntrada) ? dataEntrada : momento;
        status = StatusInternacao.CANCELADA;
    }

    public Long getPacienteId() { return getPaciente().getId(); }
    public Long getProfissionalId() { return getProfissional().getId(); }
    public Long getQuartoId() { return quartoId; }
    public void setQuartoId(Long quartoId) { this.quartoId = quartoId; }
    public LocalDateTime getDataEntrada() { return dataEntrada; }
    public LocalDate getDataPrevistaAlta() { return dataPrevistaAlta; }
    public LocalDateTime getDataEfetivaAlta() { return dataEfetivaAlta; }
    public String getMotivo() { return motivo; }
    public StatusInternacao getStatus() { return status; }
}
