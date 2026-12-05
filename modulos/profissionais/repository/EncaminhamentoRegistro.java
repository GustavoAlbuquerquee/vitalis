package br.pucminas.vitalis.profissionais.repository;

import br.pucminas.vitalis.profissionais.model.Encaminhamento;
import br.pucminas.vitalis.profissionais.model.Especialidade;

import javax.persistence.Column;
import javax.persistence.Embeddable;
import javax.persistence.EnumType;
import javax.persistence.Enumerated;

@Embeddable
public class EncaminhamentoRegistro {

    @Column(name = "paciente_id")
    private Long pacienteId;
    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Especialidade especialidade;
    @Column(length = 2000)
    private String motivo;

    protected EncaminhamentoRegistro() {
    }

    static EncaminhamentoRegistro de(Encaminhamento encaminhamento) {
        EncaminhamentoRegistro registro = new EncaminhamentoRegistro();
        registro.pacienteId = encaminhamento.getPacienteId();
        registro.especialidade = encaminhamento.getEspecialidade();
        registro.motivo = encaminhamento.getMotivo();
        return registro;
    }

    Encaminhamento paraModelo(Long clinicoGeralId) {
        return new Encaminhamento(pacienteId, clinicoGeralId, especialidade, motivo);
    }
}
