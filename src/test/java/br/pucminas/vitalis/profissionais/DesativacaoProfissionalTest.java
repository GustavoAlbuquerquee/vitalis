package br.pucminas.vitalis.profissionais;

import br.pucminas.vitalis.Cenario;
import br.pucminas.vitalis.comum.service.ProfissionalIncompativelException;
import br.pucminas.vitalis.comum.service.RecursoNaoEncontradoException;
import br.pucminas.vitalis.consultas.service.CondicaoAtendimentoException;
import br.pucminas.vitalis.profissionais.model.ProfissionalSaude;
import org.junit.jupiter.api.Test;

import static br.pucminas.vitalis.Cenario.as;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;

class DesativacaoProfissionalTest {

    private final Cenario cenario = new Cenario();
    private final Long ana = cenario.paciente("Ana");

    @Test
    void desativacaoPreservaOCadastroEOHistorico() {
        Long clinica = cenario.clinico("Dra. Helena");
        cenario.rotina(ana, clinica, as(9, 0));

        cenario.profissionais.desativar(clinica);

        ProfissionalSaude desativada = cenario.profissionais.buscar(clinica);
        assertFalse(desativada.isAtivo());
        assertEquals(7, desativada.getDisponibilidades().size());
        assertEquals(1, cenario.consultas.listar(clinica, null, null, null, null).size());
    }

    @Test
    void profissionalDesativadoNaoRecebeNovosAtendimentos() {
        Long clinica = cenario.clinico("Dra. Helena");
        Long cirurgiao = cenario.cirurgiao("Dr. Paulo", true);

        cenario.profissionais.desativar(clinica);
        cenario.profissionais.desativar(cirurgiao);

        CondicaoAtendimentoException erro = assertThrows(CondicaoAtendimentoException.class,
                () -> cenario.rotina(ana, clinica, as(10, 0)));
        assertEquals("PARTICIPANTE_INATIVO", erro.getCodigo());
        assertThrows(ProfissionalIncompativelException.class,
                () -> cenario.procedimento(ana, cirurgiao, "SC-01", as(14, 0)));
    }

    @Test
    void profissionalInexistenteNaoPodeSerDesativado() {
        assertThrows(RecursoNaoEncontradoException.class, () -> cenario.profissionais.desativar(99L));
    }
}
