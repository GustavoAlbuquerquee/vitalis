package br.pucminas.vitalis.profissionais;

import br.pucminas.vitalis.Cenario;
import br.pucminas.vitalis.comum.service.DadosInvalidosException;
import br.pucminas.vitalis.consultas.dto.ConsultaResponse;
import br.pucminas.vitalis.consultas.model.PrioridadeEmergencia;
import br.pucminas.vitalis.profissionais.model.Especialidade;
import br.pucminas.vitalis.profissionais.model.ProfissionalSaude;
import br.pucminas.vitalis.profissionais.service.ProfissionalDisponivelService;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

import static br.pucminas.vitalis.Cenario.as;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ProfissionaisDisponiveisTest {

    private final Cenario cenario = new Cenario();
    private final ProfissionalDisponivelService disponiveis =
            new ProfissionalDisponivelService(cenario.profissionais, cenario.agenda);
    private final Long ana = cenario.paciente("Ana");

    @Test
    void combinaAtivoAreaJanelaEAgenda() {
        Long livre = cenario.especialista("Dr. Abel", Especialidade.CARDIOLOGIA);
        Long ocupado = cenario.especialista("Dr. Bento", Especialidade.CARDIOLOGIA);
        Long inativo = cenario.especialista("Dr. Caio", Especialidade.CARDIOLOGIA);
        cenario.especialista("Dr. Davi", Especialidade.PEDIATRIA);
        cenario.profissionais.desativar(inativo);
        cenario.especializada(ana, ocupado, as(9, 0), Especialidade.CARDIOLOGIA);

        assertEquals(Arrays.asList(livre), ids(Especialidade.CARDIOLOGIA, as(9, 0), as(9, 30)));
        assertEquals(Arrays.asList(livre, ocupado), ids(Especialidade.CARDIOLOGIA, as(9, 30), as(10, 0)));
        assertTrue(ids(Especialidade.CARDIOLOGIA, as(17, 30), as(18, 30)).isEmpty());
        assertTrue(ids(Especialidade.NEUROLOGIA, as(9, 0), as(9, 30)).isEmpty());
    }

    @Test
    void semAreaListaTodasAsCategoriasEAgendaCruzaProcedimentos() {
        Long clinica = cenario.clinico("Dr. Abel");
        Long cardiologista = cenario.especialista("Dr. Bento", Especialidade.CARDIOLOGIA);
        Long cirurgiao = cenario.cirurgiao("Dr. Caio", true);
        cenario.procedimento(ana, cirurgiao, "SC-01", as(14, 0));

        assertEquals(Arrays.asList(clinica), ids(Especialidade.CLINICA_GERAL, as(8, 0), as(8, 30)));
        assertEquals(Arrays.asList(clinica, cardiologista, cirurgiao), ids(null, as(8, 0), as(8, 30)));
        assertEquals(Arrays.asList(clinica, cardiologista), ids(null, as(14, 30), as(15, 0)));
    }

    @Test
    void cancelamentoLiberaOHorarioEEmergenciaNaoOcupaAgenda() {
        Long clinica = cenario.clinico("Dra. Helena");
        ConsultaResponse consulta = cenario.rotina(ana, clinica, as(11, 0));
        cenario.emergencia(cenario.paciente("Bruno"), clinica, PrioridadeEmergencia.ALTA);
        assertTrue(ids(Especialidade.CLINICA_GERAL, as(11, 0), as(11, 30)).isEmpty());

        cenario.consultas.cancelar(consulta.id);

        assertEquals(Arrays.asList(clinica), ids(Especialidade.CLINICA_GERAL, as(11, 0), as(11, 30)));
    }

    @Test
    void periodoInvalidoEhRecusado() {
        assertThrows(DadosInvalidosException.class,
                () -> disponiveis.listar(Especialidade.CARDIOLOGIA, as(10, 0), as(9, 0)));
        assertThrows(DadosInvalidosException.class,
                () -> disponiveis.listar(Especialidade.CARDIOLOGIA, as(10, 0), as(10, 0)));
        assertThrows(DadosInvalidosException.class,
                () -> disponiveis.listar(Especialidade.CARDIOLOGIA, null, as(10, 0)));
    }

    private List<Long> ids(Especialidade area, LocalDateTime inicio, LocalDateTime fim) {
        return disponiveis.listar(area, inicio, fim).stream()
                .map(ProfissionalSaude::getId)
                .collect(Collectors.toList());
    }
}
