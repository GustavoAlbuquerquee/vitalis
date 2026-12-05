package br.pucminas.vitalis.profissionais;

import br.pucminas.vitalis.Cenario;
import br.pucminas.vitalis.comum.service.ProfissionalIncompativelException;
import br.pucminas.vitalis.consultas.dto.ConsultaResponse;
import br.pucminas.vitalis.procedimentos.model.ProcedimentoCirurgico;
import br.pucminas.vitalis.procedimentos.model.StatusProcedimento;
import br.pucminas.vitalis.profissionais.model.Especialidade;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import static br.pucminas.vitalis.Cenario.as;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CompatibilidadeProfissionalTest {

    private final Cenario cenario = new Cenario();
    private final Long ana = cenario.paciente("Ana");

    @Test
    void especialistaAtendeConsultaDaSuaEspecialidade() {
        Long cardiologista = cenario.especialista("Dr. Rafael", Especialidade.CARDIOLOGIA);
        ConsultaResponse consulta = cenario.especializada(ana, cardiologista, as(9, 0), Especialidade.CARDIOLOGIA);
        assertEquals(Especialidade.CARDIOLOGIA, consulta.especialidade);
    }

    @Test
    void especialistaDeOutraAreaEhIncompativelComAConsulta() {
        Long pediatra = cenario.especialista("Dra. Carla", Especialidade.PEDIATRIA);

        ProfissionalIncompativelException erro = assertThrows(ProfissionalIncompativelException.class,
                () -> cenario.especializada(ana, pediatra, as(9, 0), Especialidade.CARDIOLOGIA));

        assertEquals(HttpStatus.UNPROCESSABLE_ENTITY, erro.getStatus());
        assertTrue(erro.getMessage().contains("CARDIOLOGIA"));
        assertEquals(0, cenario.consultas.listar(pediatra, null, null, null, null).size());
    }

    @Test
    void clinicoGeralNaoRealizaConsultaEspecializada() {
        Long clinica = cenario.clinico("Dra. Helena");
        assertThrows(ProfissionalIncompativelException.class,
                () -> cenario.especializada(ana, clinica, as(9, 0), Especialidade.NEUROLOGIA));
    }

    @Test
    void incompatibilidadeEhVerificadaAntesDaAgenda() {
        Long pediatra = cenario.especialista("Dra. Carla", Especialidade.PEDIATRIA);
        cenario.especializada(ana, pediatra, as(9, 0), Especialidade.PEDIATRIA);
        Long bruno = cenario.paciente("Bruno");
        assertThrows(ProfissionalIncompativelException.class,
                () -> cenario.especializada(bruno, pediatra, as(9, 0), Especialidade.ORTOPEDIA));
    }

    @Test
    void cirurgiaoAtivoEstaHabilitadoParaProcedimento() {
        Long cirurgiao = cenario.cirurgiao("Dr. Paulo", true);
        ProcedimentoCirurgico procedimento = cenario.procedimento(ana, cirurgiao, "SC-01", as(8, 0));
        assertEquals(StatusProcedimento.AGENDADO, procedimento.getStatus());
        assertEquals("SC-01", procedimento.getSalaCirurgica());
    }

    @Test
    void procedimentoCirurgicoNaoAceitaProfissionalSemHabilitacaoCirurgica() {
        Long clinica = cenario.clinico("Dra. Helena");
        Long cardiologista = cenario.especialista("Dr. Rafael", Especialidade.CARDIOLOGIA);

        assertThrows(ProfissionalIncompativelException.class,
                () -> cenario.procedimento(ana, clinica, "SC-01", as(8, 0)));
        assertThrows(ProfissionalIncompativelException.class,
                () -> cenario.procedimento(ana, cardiologista, "SC-01", as(8, 0)));
        assertEquals(0, cenario.procedimentos.listar(null).size());
    }

    @Test
    void cirurgiaoInativoNaoEstaHabilitado() {
        Long inativo = cenario.cirurgiao("Dr. Afastado", false);
        assertThrows(ProfissionalIncompativelException.class,
                () -> cenario.procedimento(ana, inativo, "SC-01", as(8, 0)));
    }
}
