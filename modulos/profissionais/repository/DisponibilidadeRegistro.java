package br.pucminas.vitalis.profissionais.repository;

import br.pucminas.vitalis.profissionais.model.DiaSemana;
import br.pucminas.vitalis.profissionais.model.Disponibilidade;

import javax.persistence.Column;
import javax.persistence.Embeddable;
import javax.persistence.EnumType;
import javax.persistence.Enumerated;
import java.time.LocalTime;

@Embeddable
public class DisponibilidadeRegistro {

    @Column(name = "disponibilidade_id")
    private Long id;
    @Enumerated(EnumType.STRING)
    @Column(name = "dia_semana", length = 10)
    private DiaSemana diaSemana;
    @Column(name = "hora_inicio")
    private LocalTime horaInicio;
    @Column(name = "hora_fim")
    private LocalTime horaFim;

    protected DisponibilidadeRegistro() {
    }

    static DisponibilidadeRegistro de(Disponibilidade disponibilidade) {
        DisponibilidadeRegistro registro = new DisponibilidadeRegistro();
        registro.id = disponibilidade.getId();
        registro.diaSemana = disponibilidade.getDiaSemana();
        registro.horaInicio = disponibilidade.getHoraInicio();
        registro.horaFim = disponibilidade.getHoraFim();
        return registro;
    }

    Disponibilidade paraModelo() {
        return new Disponibilidade(id, diaSemana, horaInicio, horaFim);
    }
}
