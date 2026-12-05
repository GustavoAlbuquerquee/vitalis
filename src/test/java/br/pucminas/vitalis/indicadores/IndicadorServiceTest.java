package br.pucminas.vitalis.indicadores;

import br.pucminas.vitalis.Cenario;
import br.pucminas.vitalis.comum.service.DadosInvalidosException;
import br.pucminas.vitalis.consultas.dto.ConsultaResponse;
import br.pucminas.vitalis.consultas.model.PrioridadeEmergencia;
import br.pucminas.vitalis.indicadores.dto.AtendimentosProfissionalResponse;
import br.pucminas.vitalis.indicadores.dto.OcupacaoQuartosResponse;
import br.pucminas.vitalis.internacoes.model.Internacao;
import br.pucminas.vitalis.profissionais.model.Especialidade;
import br.pucminas.vitalis.quartos.model.Quarto;
import br.pucminas.vitalis.quartos.model.SituacaoQuarto;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static br.pucminas.vitalis.Cenario.as;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class IndicadorServiceTest {

    private final Cenario cenario = new Cenario();
    private final Long ana = cenario.paciente("Ana");
    private final Long bruno = cenario.paciente("Bruno");
    private final Long clinica = cenario.clinico("Dra. Helena");
    private final Long cardiologista = cenario.especialista("Dr. Rafael", Especialidade.CARDIOLOGIA);

    private void realizar(ConsultaResponse consulta) {
        cenario.consultas.confirmar(consulta.id);
        cenario.consultas.iniciar(consulta.id);
        cenario.consultas.concluir(consulta.id, "Realizada");
    }

    @Test
    void contaConsultasRealizadasNoPeriodo() {
        realizar(cenario.rotina(ana, clinica, as(9, 0)));
        realizar(cenario.rotina(ana, clinica, LocalDateTime.of(2030, 1, 21, 9, 0)));
        cenario.rotina(bruno, clinica, as(10, 0));

        assertEquals(1, cenario.indicadores.consultasRealizadas(LocalDate.of(2030, 1, 7), LocalDate.of(2030, 1, 13))
                .getQuantidade());
        assertEquals(2, cenario.indicadores.consultasRealizadas(null, null).getQuantidade());
        assertEquals(0, cenario.indicadores.consultasRealizadas(LocalDate.of(2030, 2, 1), null).getQuantidade());
    }

    @Test
    void periodoInvertidoEhRecusado() {
        assertThrows(DadosInvalidosException.class, () -> cenario.indicadores.consultasRealizadas(
                LocalDate.of(2030, 1, 10), LocalDate.of(2030, 1, 1)));
    }

    @Test
    void contaAtendimentosPorModalidade() {
        cenario.rotina(ana, clinica, as(9, 0));
        cenario.rotina(bruno, clinica, as(10, 0));
        cenario.especializada(ana, cardiologista, as(11, 0), Especialidade.CARDIOLOGIA);
        cenario.emergencia(bruno, clinica, PrioridadeEmergencia.ALTA);
        cenario.procedimento(ana, cenario.cirurgiao("Dr. Paulo", true), "SC-01", as(14, 0));

        Map<String, Long> porModalidade = cenario.indicadores.atendimentosPorModalidade(null, null);

        assertEquals(2L, porModalidade.get("ROTINA"));
        assertEquals(1L, porModalidade.get("ESPECIALIZADA"));
        assertEquals(1L, porModalidade.get("EMERGENCIA"));
        assertEquals(1L, porModalidade.get("CIRURGIA"));
    }

    @Test
    void contaQuartosDisponiveisOcupadosEBloqueados() {
        Quarto lotado = cenario.quarto("101", 1);
        Quarto parcial = cenario.quarto("102", 3);
        Quarto bloqueado = cenario.quarto("103", 2);
        cenario.quarto("104", 2);
        Internacao internacao = cenario.internar(ana, clinica, lotado.getId(), LocalDateTime.of(2030, 1, 2, 8, 0));
        cenario.internar(bruno, clinica, parcial.getId(), LocalDateTime.of(2030, 1, 2, 8, 0));
        cenario.quartos.atualizarBloqueio(bloqueado.getId(), SituacaoQuarto.MANUTENCAO);

        OcupacaoQuartosResponse ocupacao = cenario.indicadores.ocupacaoQuartos();

        assertEquals(4, ocupacao.getTotal());
        assertEquals(2, ocupacao.getDisponiveis());
        assertEquals(1, ocupacao.getOcupados());
        assertEquals(1, ocupacao.getBloqueados());
        assertEquals(2, ocupacao.getLeitosOcupados());
        assertEquals(4, ocupacao.getLeitosLivres());
        assertEquals(1L, ocupacao.getPorSituacao().get(SituacaoQuarto.MANUTENCAO));

        cenario.internacoes.registrarAlta(internacao.getId(), LocalDateTime.of(2030, 1, 3, 8, 0));
        assertEquals(3, cenario.indicadores.ocupacaoQuartos().getDisponiveis());
        assertEquals(0, cenario.indicadores.ocupacaoQuartos().getOcupados());
    }

    @Test
    void contaAtendimentosPorProfissionalEmOrdemDecrescente() {
        cenario.rotina(ana, clinica, as(9, 0));
        cenario.rotina(bruno, clinica, as(10, 0));
        cenario.especializada(ana, cardiologista, as(11, 0), Especialidade.CARDIOLOGIA);

        List<AtendimentosProfissionalResponse> ranking = cenario.indicadores.atendimentosPorProfissional(null, null);

        assertEquals(2, ranking.size());
        assertEquals(clinica, ranking.get(0).getProfissionalId());
        assertEquals("Dra. Helena", ranking.get(0).getProfissionalNome());
        assertEquals(2, ranking.get(0).getQuantidade());
        assertEquals(1, ranking.get(1).getQuantidade());
    }

    @Test
    void painelReuneTodosOsIndicadores() {
        realizar(cenario.rotina(ana, clinica, as(9, 0)));
        cenario.quarto("101", 2);
        assertEquals(1, cenario.indicadores.painel(null, null).getConsultasRealizadas().getQuantidade());
        assertEquals(1, cenario.indicadores.painel(null, null).getOcupacaoQuartos().getDisponiveis());
    }
}
