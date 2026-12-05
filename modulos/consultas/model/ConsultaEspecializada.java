package br.pucminas.vitalis.consultas.model;

import br.pucminas.vitalis.comum.model.Campos;
import br.pucminas.vitalis.comum.service.AgendaService;
import br.pucminas.vitalis.comum.service.ProfissionalIncompativelException;
import br.pucminas.vitalis.pacientes.model.Paciente;
import br.pucminas.vitalis.profissionais.model.Especialidade;
import br.pucminas.vitalis.profissionais.model.Especialista;
import br.pucminas.vitalis.profissionais.model.ProfissionalSaude;
import java.time.LocalDateTime;

public class ConsultaEspecializada extends ConsultaAgendada {
    private final Especialidade especialidade;

    public ConsultaEspecializada(Long id, Paciente paciente, ProfissionalSaude profissional,
                                 LocalDateTime inicio, int duracao, String motivo,
                                 LocalDateTime criadoEm, AgendaService agenda, Especialidade especialidade) {
        super(id, paciente, profissional, inicio, duracao, motivo, criadoEm, agenda);
        Campos.exigir(especialidade != null, "Especialidade é obrigatória");
        this.especialidade = especialidade;
    }

    @Override public void validarCondicoes() {
        validarCompatibilidade();
        validarAgenda();
    }

    public void validarCompatibilidade() {
        if (!(getProfissional() instanceof Especialista)
                || !((Especialista) getProfissional()).atendeNaEspecialidade(especialidade)) {
            throw new ProfissionalIncompativelException("O profissional " + getProfissional().getNome()
                    + " não atua na especialidade " + especialidade
                    + " solicitada para a consulta especializada");
        }
    }

    public Especialidade getEspecialidade() { return especialidade; }
    @Override public ModalidadeConsulta getModalidade() { return ModalidadeConsulta.ESPECIALIZADA; }
}
