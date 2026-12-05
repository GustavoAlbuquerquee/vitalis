package br.pucminas.vitalis.comum.service;

import br.pucminas.vitalis.Cenario;
import br.pucminas.vitalis.consultas.dto.ConsultaResponse;
import br.pucminas.vitalis.consultas.model.ModalidadeConsulta;
import br.pucminas.vitalis.consultas.model.PrioridadeEmergencia;
import br.pucminas.vitalis.procedimentos.model.ProcedimentoCirurgico;
import br.pucminas.vitalis.profissionais.model.Especialidade;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import static br.pucminas.vitalis.Cenario.as;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AgendaDisponibilidadeTest {

    private final Cenario cenario = new Cenario();
    private final Long ana = cenario.paciente("Ana");
    private final Long bruno = cenario.paciente("Bruno");
    private final Long clinica = cenario.clinico("Dra. Helena");
    private final Long cardiologista = cenario.especialista("Dr. Rafael", Especialidade.CARDIOLOGIA);

    @Test
    void profissionalDisponivelAceitaAtendimentosEmHorariosDiferentes() {
        cenario.rotina(ana, clinica, as(9, 0));
        assertDoesNotThrow(() -> cenario.rotina(bruno, clinica, as(9, 30)));
        assertEquals(2, cenario.consultas.listar(clinica, null, null, null, null).size());
    }

    @Test
    void profissionalNaoPodeTerDoisAtendimentosNoMesmoHorario() {
        cenario.rotina(ana, clinica, as(9, 0));

        AtendimentoIndisponivelException erro = assertThrows(AtendimentoIndisponivelException.class,
                () -> cenario.rotina(bruno, clinica, as(9, 15)));

        assertEquals(HttpStatus.CONFLICT, erro.getStatus());
        assertTrue(erro.getMessage().contains("profissional"));
        assertEquals(1, cenario.consultas.listar(clinica, null, null, null, null).size());
    }

    @Test
    void pacienteNaoPodeTerDoisAtendimentosSimultaneosComProfissionaisDiferentes() {
        cenario.rotina(ana, clinica, as(10, 0));

        AtendimentoIndisponivelException erro = assertThrows(AtendimentoIndisponivelException.class,
                () -> cenario.especializada(ana, cardiologista, as(10, 15), Especialidade.CARDIOLOGIA));

        assertTrue(erro.getMessage().contains("paciente"));
        assertEquals(0, cenario.consultas.listar(cardiologista, null, null, null, null).size());
    }

    @Test
    void pacientePodeTerAtendimentosEmSequenciaSemSobreposicao() {
        cenario.rotina(ana, clinica, as(10, 0));
        ConsultaResponse seguinte = cenario.especializada(ana, cardiologista, as(10, 30), Especialidade.CARDIOLOGIA);
        assertEquals(ModalidadeConsulta.ESPECIALIZADA, seguinte.modalidade);
    }

    @Test
    void consultaCanceladaLiberaHorarioDoProfissionalEDoPaciente() {
        ConsultaResponse primeira = cenario.rotina(ana, clinica, as(11, 0));
        cenario.consultas.cancelar(primeira.id);
        assertDoesNotThrow(() -> cenario.rotina(ana, clinica, as(11, 0)));
    }

    @Test
    void pacienteComCirurgiaNaoPodeTerConsultaNoMesmoPeriodo() {
        Long cirurgiao = cenario.cirurgiao("Dr. Paulo", true);
        cenario.procedimento(ana, cirurgiao, "SC-01", as(14, 0));

        assertThrows(AtendimentoIndisponivelException.class, () -> cenario.rotina(ana, clinica, as(14, 30)));
    }

    @Test
    void salaCirurgicaReservadaNaoAceitaOutroProcedimentoNoMesmoPeriodo() {
        Long primeiroCirurgiao = cenario.cirurgiao("Dr. Paulo", true);
        Long segundoCirurgiao = cenario.cirurgiao("Dra. Marta", true);
        cenario.procedimento(ana, primeiroCirurgiao, "SC-01", as(8, 0));

        AtendimentoIndisponivelException erro = assertThrows(AtendimentoIndisponivelException.class,
                () -> cenario.procedimento(bruno, segundoCirurgiao, "sc-01", as(8, 30)));

        assertTrue(erro.getMessage().contains("SC-01"));
        assertDoesNotThrow(() -> cenario.procedimento(bruno, segundoCirurgiao, "SC-02", as(8, 30)));
    }

    @Test
    void salaCirurgicaAceitaProcedimentoAposOTerminoOuCancelamentoDoAnterior() {
        Long primeiroCirurgiao = cenario.cirurgiao("Dr. Paulo", true);
        Long segundoCirurgiao = cenario.cirurgiao("Dra. Marta", true);
        ProcedimentoCirurgico anterior = cenario.procedimento(ana, primeiroCirurgiao, "SC-03", as(8, 0));

        assertDoesNotThrow(() -> cenario.procedimento(bruno, segundoCirurgiao, "SC-03", as(9, 0)));
        Long clara = cenario.paciente("Clara");
        Long terceiroCirurgiao = cenario.cirurgiao("Dr. Igor", true);
        assertThrows(AtendimentoIndisponivelException.class,
                () -> cenario.procedimento(clara, terceiroCirurgiao, "SC-03", as(8, 15)));

        cenario.procedimentos.cancelar(anterior.getId());
        assertDoesNotThrow(() -> cenario.procedimento(clara, terceiroCirurgiao, "SC-03", as(8, 0)));
    }

    @Test
    void emergenciaNaoOcupaAgendaDeAgendamentos() {
        cenario.rotina(ana, clinica, as(9, 0));
        assertDoesNotThrow(() -> cenario.emergencia(bruno, clinica, PrioridadeEmergencia.ALTA));
    }
}
