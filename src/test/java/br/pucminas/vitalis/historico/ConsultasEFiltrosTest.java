package br.pucminas.vitalis.historico;

import br.pucminas.vitalis.Cenario;
import br.pucminas.vitalis.comum.service.RecursoNaoEncontradoException;
import br.pucminas.vitalis.consultas.dto.ConsultaResponse;
import br.pucminas.vitalis.consultas.model.PrioridadeEmergencia;
import br.pucminas.vitalis.consultas.model.SituacaoConsulta;
import br.pucminas.vitalis.historico.dto.AtendimentoResumo;
import br.pucminas.vitalis.profissionais.model.Especialidade;
import br.pucminas.vitalis.quartos.model.Quarto;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

import static br.pucminas.vitalis.Cenario.as;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ConsultasEFiltrosTest {

    private final Cenario cenario = new Cenario();
    private final Long ana = cenario.paciente("Ana");
    private final Long bruno = cenario.paciente("Bruno");
    private final Long clinica = cenario.clinico("Dra. Helena");
    private final Long cardiologista = cenario.especialista("Dr. Rafael", Especialidade.CARDIOLOGIA);
    private final Long cirurgiao = cenario.cirurgiao("Dr. Paulo", true);

    @Test
    void atendimentosDoPacienteConsolidamConsultasProcedimentosEInternacoes() {
        cenario.rotina(ana, clinica, as(9, 0));
        cenario.procedimento(ana, cirurgiao, "SC-01", as(14, 0));
        Quarto quarto = cenario.quarto("101", 2);
        cenario.internar(ana, clinica, quarto.getId(), LocalDateTime.of(2030, 1, 2, 8, 0));
        cenario.rotina(bruno, clinica, as(10, 0));

        List<AtendimentoResumo> historico = cenario.historico.historicoDoPaciente(ana, null, null);

        assertEquals(3, historico.size());
        assertTrue(historico.stream().allMatch(a -> a.getPacienteId().equals(ana)));
        assertEquals(Arrays.asList("CIRURGIA", "ROTINA", "INTERNACAO"),
                historico.stream().map(AtendimentoResumo::getModalidade).collect(Collectors.toList()));
    }

    @Test
    void historicoDePacienteInexistenteRetornaNaoEncontrado() {
        assertThrows(RecursoNaoEncontradoException.class, () -> cenario.historico.historicoDoPaciente(99L, null, null));
    }

    @Test
    void filtraConsultasPorProfissionalResponsavel() {
        cenario.rotina(ana, clinica, as(9, 0));
        cenario.rotina(bruno, clinica, as(10, 0));
        cenario.especializada(ana, cardiologista, as(11, 0), Especialidade.CARDIOLOGIA);

        List<ConsultaResponse> daClinica = cenario.consultas.listar(clinica, null, null, null, null);
        List<ConsultaResponse> doCardiologista = cenario.consultas.listar(cardiologista, null, null, null, null);

        assertEquals(2, daClinica.size());
        assertTrue(daClinica.stream().allMatch(c -> c.profissionalId.equals(clinica)));
        assertEquals(1, doCardiologista.size());
    }

    @Test
    void filtraAtendimentosPorSituacao() {
        ConsultaResponse cancelada = cenario.rotina(ana, clinica, as(9, 0));
        cenario.rotina(bruno, clinica, as(10, 0));
        cenario.consultas.cancelar(cancelada.id);

        assertEquals(1, cenario.consultas.listar(null, null, null, SituacaoConsulta.CANCELADA, null).size());
        assertEquals(1, cenario.consultas.listar(null, null, null, SituacaoConsulta.AGENDADA, null).size());
        List<AtendimentoResumo> canceladas = cenario.historico.listar(null, null, "cancelada", null, null, null);
        assertEquals(1, canceladas.size());
        assertEquals(cancelada.id, canceladas.get(0).getId());
    }

    @Test
    void combinaCriteriosDePacienteProfissionalEPeriodo() {
        cenario.rotina(ana, clinica, as(9, 0));
        cenario.rotina(ana, clinica, LocalDateTime.of(2030, 1, 14, 9, 0));
        cenario.rotina(bruno, clinica, as(10, 0));

        List<AtendimentoResumo> filtrados = cenario.historico.listar(ana, clinica, null, "ROTINA",
                LocalDate.of(2030, 1, 7), LocalDate.of(2030, 1, 7));

        assertEquals(1, filtrados.size());
        assertEquals(Cenario.as(9, 0), filtrados.get(0).getInicio());
    }

    @Test
    void consultaQuartosDisponiveisOrdenadosPorVagas() {
        Quarto pequeno = cenario.quarto("101", 1);
        Quarto grande = cenario.quarto("102", 4);
        Quarto lotado = cenario.quarto("103", 1);
        cenario.internar(ana, clinica, lotado.getId(), LocalDateTime.of(2030, 1, 2, 8, 0));

        List<Quarto> disponiveis = cenario.quartos.listarDisponiveis(null, null);

        assertEquals(Arrays.asList(grande, pequeno), disponiveis);
    }

    @Test
    void ordenaEmergenciasPelaClassificacaoDePrioridade() {
        Long clara = cenario.paciente("Clara");
        ConsultaResponse baixa = cenario.emergencia(ana, clinica, PrioridadeEmergencia.BAIXA);
        ConsultaResponse critica = cenario.emergencia(bruno, clinica, PrioridadeEmergencia.CRITICA);
        ConsultaResponse moderada = cenario.emergencia(clara, clinica, PrioridadeEmergencia.MODERADA);

        List<Long> fila = cenario.consultas.filaDeEmergencia(SituacaoConsulta.AGUARDANDO).stream()
                .map(c -> c.id).collect(Collectors.toList());

        assertEquals(Arrays.asList(critica.id, moderada.id, baixa.id), fila);
    }
}
