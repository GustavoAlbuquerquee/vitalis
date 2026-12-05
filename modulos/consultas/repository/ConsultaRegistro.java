package br.pucminas.vitalis.consultas.repository;

import br.pucminas.vitalis.consultas.model.AtendimentoEmergencia;
import br.pucminas.vitalis.consultas.model.Consulta;
import br.pucminas.vitalis.consultas.model.ConsultaAgendada;
import br.pucminas.vitalis.consultas.model.ConsultaEspecializada;
import br.pucminas.vitalis.consultas.model.ModalidadeConsulta;
import br.pucminas.vitalis.consultas.model.PrioridadeEmergencia;
import br.pucminas.vitalis.consultas.model.StatusConsulta;
import br.pucminas.vitalis.profissionais.model.Especialidade;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.EnumType;
import javax.persistence.Enumerated;
import javax.persistence.Id;
import javax.persistence.Index;
import javax.persistence.Table;
import java.time.LocalDateTime;

@Entity
@Table(name = "consulta", indexes = {
        @Index(name = "idx_consulta_profissional_inicio", columnList = "profissional_id, inicio"),
        @Index(name = "idx_consulta_paciente_inicio", columnList = "paciente_id, inicio")
})
public class ConsultaRegistro {

    @Id
    private Long id;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ModalidadeConsulta modalidade;
    @Column(name = "paciente_id", nullable = false)
    private Long pacienteId;
    @Column(name = "profissional_id", nullable = false)
    private Long profissionalId;
    @Column(nullable = false, length = 2000)
    private String motivo;
    @Column(name = "criado_em", nullable = false)
    private LocalDateTime criadoEm;
    @Column(nullable = false)
    private LocalDateTime inicio;
    @Column(name = "duracao_minutos")
    private Integer duracaoMinutos;
    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Especialidade especialidade;
    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private PrioridadeEmergencia prioridade;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatusConsulta status;
    @Column(length = 10000)
    private String observacoes;
    @Column(name = "iniciado_em")
    private LocalDateTime iniciadoEm;
    @Column(name = "concluido_em")
    private LocalDateTime concluidoEm;

    protected ConsultaRegistro() {
    }

    public static ConsultaRegistro de(Consulta consulta) {
        ConsultaRegistro registro = new ConsultaRegistro();
        registro.id = consulta.getId();
        registro.modalidade = consulta.getModalidade();
        registro.pacienteId = consulta.getPaciente().getId();
        registro.profissionalId = consulta.getProfissional().getId();
        registro.motivo = consulta.getMotivo();
        registro.criadoEm = consulta.getCriadoEm();
        registro.inicio = consulta.getInicio();
        registro.status = consulta.getStatus();
        registro.observacoes = consulta.getObservacoes();
        if (consulta instanceof ConsultaAgendada) {
            registro.duracaoMinutos = ((ConsultaAgendada) consulta).getDuracaoMinutos();
        }
        if (consulta instanceof ConsultaEspecializada) {
            registro.especialidade = ((ConsultaEspecializada) consulta).getEspecialidade();
        }
        if (consulta instanceof AtendimentoEmergencia) {
            AtendimentoEmergencia emergencia = (AtendimentoEmergencia) consulta;
            registro.prioridade = emergencia.getPrioridade();
            registro.iniciadoEm = emergencia.getIniciadoEm();
            registro.concluidoEm = emergencia.getConcluidoEm();
        }
        return registro;
    }

    public Long getId() { return id; }
    public ModalidadeConsulta getModalidade() { return modalidade; }
    public Long getPacienteId() { return pacienteId; }
    public Long getProfissionalId() { return profissionalId; }
    public String getMotivo() { return motivo; }
    public LocalDateTime getCriadoEm() { return criadoEm; }
    public LocalDateTime getInicio() { return inicio; }
    public Integer getDuracaoMinutos() { return duracaoMinutos; }
    public Especialidade getEspecialidade() { return especialidade; }
    public PrioridadeEmergencia getPrioridade() { return prioridade; }
    public StatusConsulta getStatus() { return status; }
    public String getObservacoes() { return observacoes; }
    public LocalDateTime getIniciadoEm() { return iniciadoEm; }
    public LocalDateTime getConcluidoEm() { return concluidoEm; }
}
