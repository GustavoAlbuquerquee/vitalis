package br.pucminas.vitalis.internacoes;

import br.pucminas.vitalis.Cenario;
import br.pucminas.vitalis.internacoes.model.Internacao;
import br.pucminas.vitalis.quartos.model.Quarto;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FimDaInternacaoTest {

    private final Cenario cenario = new Cenario();
    private final Long clinica = cenario.clinico("Dra. Helena");
    private final LocalDateTime entrada = LocalDateTime.of(2030, 1, 2, 8, 0);

    @Test
    void internacaoAtivaNaoInformaFimMasContinuaOcupandoOPeriodoEmAberto() {
        Quarto quarto = cenario.quarto("401", 1);
        Internacao internacao = cenario.internar(cenario.paciente("Ana"), clinica, quarto.getId(), entrada);

        assertNull(internacao.getFimEfetivo());
        assertEquals(LocalDateTime.MAX, internacao.getFim());
        assertTrue(internacao.sobrepoe(entrada.plusYears(5), entrada.plusYears(5).plusHours(1)));
        assertNull(cenario.historico.listar(null, null, null, "INTERNACAO", null, null).get(0).getFim());
    }

    @Test
    void altaPreencheOFimEEncerraOPeriodoOcupado() {
        Quarto quarto = cenario.quarto("402", 1);
        Internacao internacao = cenario.internar(cenario.paciente("Bruno"), clinica, quarto.getId(), entrada);
        LocalDateTime alta = entrada.plusDays(2);

        cenario.internacoes.registrarAlta(internacao.getId(), alta);

        assertEquals(alta, internacao.getFimEfetivo());
        assertEquals(alta, internacao.getFim());
        assertTrue(internacao.sobrepoe(entrada.plusDays(1), entrada.plusDays(1).plusHours(1)));
        assertFalse(internacao.sobrepoe(alta, alta.plusHours(1)));
    }
}
