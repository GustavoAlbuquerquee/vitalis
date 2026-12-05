package br.pucminas.vitalis.internacoes.repository;

import br.pucminas.vitalis.internacoes.model.Internacao;
import br.pucminas.vitalis.internacoes.model.StatusInternacao;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.EnumType;
import javax.persistence.Enumerated;
import javax.persistence.Id;
import javax.persistence.Index;
import javax.persistence.Table;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "internacao", indexes = {
        @Index(name = "idx_internacao_quarto_status", columnList = "quarto_id, status"),
        @Index(name = "idx_internacao_paciente_status", columnList = "paciente_id, status")
})
public class InternacaoRegistro {

    @Id
    private Long id;
    @Column(name = "paciente_id", nullable = false)
    private Long pacienteId;
    @Column(name = "profissional_id", nullable = false)
    private Long profissionalId;
    @Column(name = "quarto_id", nullable = false)
    private Long quartoId;
    @Column(name = "data_entrada", nullable = false)
    private LocalDateTime dataEntrada;
    @Column(name = "data_prevista_alta", nullable = false)
    private LocalDate dataPrevistaAlta;
    @Column(name = "data_efetiva_alta")
    private LocalDateTime dataEfetivaAlta;
    @Column(nullable = false, length = 2000)
    private String motivo;
    @Column(length = 10000)
    private String observacoes;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatusInternacao status;

    protected InternacaoRegistro() {
    }

    public static InternacaoRegistro de(Internacao internacao) {
        InternacaoRegistro registro = new InternacaoRegistro();
        registro.id = internacao.getId();
        registro.pacienteId = internacao.getPacienteId();
        registro.profissionalId = internacao.getProfissionalId();
        registro.quartoId = internacao.getQuartoId();
        registro.dataEntrada = internacao.getDataEntrada();
        registro.dataPrevistaAlta = internacao.getDataPrevistaAlta();
        registro.dataEfetivaAlta = internacao.getDataEfetivaAlta();
        registro.motivo = internacao.getMotivo();
        registro.observacoes = internacao.getObservacoes();
        registro.status = internacao.getStatus();
        return registro;
    }

    public Long getId() { return id; }
    public Long getPacienteId() { return pacienteId; }
    public Long getProfissionalId() { return profissionalId; }
    public Long getQuartoId() { return quartoId; }
    public LocalDateTime getDataEntrada() { return dataEntrada; }
    public LocalDate getDataPrevistaAlta() { return dataPrevistaAlta; }
    public LocalDateTime getDataEfetivaAlta() { return dataEfetivaAlta; }
    public String getMotivo() { return motivo; }
    public String getObservacoes() { return observacoes; }
    public StatusInternacao getStatus() { return status; }
}
