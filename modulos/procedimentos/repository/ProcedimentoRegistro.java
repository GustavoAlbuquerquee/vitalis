package br.pucminas.vitalis.procedimentos.repository;

import br.pucminas.vitalis.procedimentos.model.ProcedimentoCirurgico;
import br.pucminas.vitalis.procedimentos.model.StatusProcedimento;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.EnumType;
import javax.persistence.Enumerated;
import javax.persistence.Id;
import javax.persistence.Index;
import javax.persistence.Table;
import java.time.LocalDateTime;

@Entity
@Table(name = "procedimento_cirurgico", indexes = {
        @Index(name = "idx_procedimento_sala_prevista", columnList = "sala_cirurgica, data_hora_prevista"),
        @Index(name = "idx_procedimento_cirurgiao_prevista", columnList = "cirurgiao_id, data_hora_prevista")
})
public class ProcedimentoRegistro {

    @Id
    private Long id;
    @Column(name = "paciente_id", nullable = false)
    private Long pacienteId;
    @Column(name = "cirurgiao_id", nullable = false)
    private Long cirurgiaoId;
    @Column(nullable = false, length = 2000)
    private String descricao;
    @Column(name = "tipo_cirurgia", nullable = false, length = 120)
    private String tipoCirurgia;
    @Column(name = "sala_cirurgica", length = 40)
    private String salaCirurgica;
    @Column(name = "duracao_minutos", nullable = false)
    private int duracaoMinutos;
    @Column(name = "observacoes_pre_operatorias", length = 10000)
    private String observacoesPreOperatorias;
    @Column(name = "observacoes_pos_operatorias", length = 10000)
    private String observacoesPosOperatorias;
    @Column(name = "data_hora_prevista", nullable = false)
    private LocalDateTime dataHoraPrevista;
    @Column(name = "data_hora_efetiva")
    private LocalDateTime dataHoraEfetiva;
    @Column(name = "data_hora_conclusao")
    private LocalDateTime dataHoraConclusao;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatusProcedimento status;

    protected ProcedimentoRegistro() {
    }

    public static ProcedimentoRegistro de(ProcedimentoCirurgico procedimento) {
        ProcedimentoRegistro registro = new ProcedimentoRegistro();
        registro.id = procedimento.getId();
        registro.pacienteId = procedimento.getPacienteId();
        registro.cirurgiaoId = procedimento.getCirurgiao().getId();
        registro.descricao = procedimento.getDescricao();
        registro.tipoCirurgia = procedimento.getTipoCirurgia();
        registro.salaCirurgica = procedimento.getSalaCirurgica();
        registro.duracaoMinutos = procedimento.getDuracaoMinutos();
        registro.observacoesPreOperatorias = procedimento.getObservacoesPreOperatorias();
        registro.observacoesPosOperatorias = procedimento.getObservacoesPosOperatorias();
        registro.dataHoraPrevista = procedimento.getDataHoraPrevista();
        registro.dataHoraEfetiva = procedimento.getDataHoraEfetiva();
        registro.dataHoraConclusao = procedimento.getDataHoraConclusao();
        registro.status = procedimento.getStatus();
        return registro;
    }

    public Long getId() { return id; }
    public Long getPacienteId() { return pacienteId; }
    public Long getCirurgiaoId() { return cirurgiaoId; }
    public String getDescricao() { return descricao; }
    public String getTipoCirurgia() { return tipoCirurgia; }
    public String getSalaCirurgica() { return salaCirurgica; }
    public int getDuracaoMinutos() { return duracaoMinutos; }
    public String getObservacoesPreOperatorias() { return observacoesPreOperatorias; }
    public String getObservacoesPosOperatorias() { return observacoesPosOperatorias; }
    public LocalDateTime getDataHoraPrevista() { return dataHoraPrevista; }
    public LocalDateTime getDataHoraEfetiva() { return dataHoraEfetiva; }
    public LocalDateTime getDataHoraConclusao() { return dataHoraConclusao; }
    public StatusProcedimento getStatus() { return status; }
}
