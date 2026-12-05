package br.pucminas.vitalis.internacoes.dto;

import br.pucminas.vitalis.internacoes.model.Internacao;
import br.pucminas.vitalis.internacoes.model.StatusInternacao;
import br.pucminas.vitalis.quartos.model.Quarto;

import java.time.LocalDateTime;

public class HistoricoInternacaoResponse {

    private final Long internacaoId;
    private final Long pacienteId;
    private final String pacienteNome;
    private final Long quartoId;
    private final String quartoNumero;
    private final LocalDateTime entrada;
    private final LocalDateTime saida;
    private final StatusInternacao status;
    private final String motivo;

    public HistoricoInternacaoResponse(Internacao internacao, Quarto quarto) {
        this.internacaoId = internacao.getId();
        this.pacienteId = internacao.getPacienteId();
        this.pacienteNome = internacao.getPaciente().getNome();
        this.quartoId = internacao.getQuartoId();
        this.quartoNumero = quarto.getNumero();
        this.entrada = internacao.getDataEntrada();
        this.saida = internacao.getDataEfetivaAlta();
        this.status = internacao.getStatus();
        this.motivo = internacao.getMotivo();
    }

    public Long getInternacaoId() { return internacaoId; }
    public Long getPacienteId() { return pacienteId; }
    public String getPacienteNome() { return pacienteNome; }
    public Long getQuartoId() { return quartoId; }
    public String getQuartoNumero() { return quartoNumero; }
    public LocalDateTime getEntrada() { return entrada; }
    public LocalDateTime getSaida() { return saida; }
    public StatusInternacao getStatus() { return status; }
    public String getMotivo() { return motivo; }
}
