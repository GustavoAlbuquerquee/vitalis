package br.pucminas.vitalis.quartos;

import br.pucminas.vitalis.Cenario;
import br.pucminas.vitalis.comum.service.NumeroQuartoDuplicadoException;
import br.pucminas.vitalis.comum.service.QuartoIndisponivelException;
import br.pucminas.vitalis.comum.service.QuartoOcupadoException;
import br.pucminas.vitalis.comum.service.RecursoNaoEncontradoException;
import br.pucminas.vitalis.comum.service.TipoQuartoIncompativelException;
import br.pucminas.vitalis.indicadores.dto.OcupacaoQuartosResponse;
import br.pucminas.vitalis.internacoes.model.Internacao;
import br.pucminas.vitalis.quartos.model.Quarto;
import br.pucminas.vitalis.quartos.model.SituacaoQuarto;
import br.pucminas.vitalis.quartos.model.TipoQuarto;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;

import static br.pucminas.vitalis.quartos.TipoQuartoTest.quarto;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class EdicaoDesativacaoQuartoTest {

    private final Cenario cenario = new Cenario();
    private final Long clinica = cenario.clinico("Dra. Helena");
    private final LocalDateTime entrada = LocalDateTime.of(2030, 1, 2, 8, 0);

    @Test
    void quartoLivrePodeSerAlteradoDentroDaRegraDoTipo() {
        Quarto quarto = cenario.quarto("101", 4);

        Quarto alterado = cenario.quartos.atualizar(quarto.getId(), quarto(" 101-B ", 1, TipoQuarto.UTI));

        assertEquals("101-B", alterado.getNumero());
        assertEquals(3, alterado.getAndar());
        assertEquals(1, alterado.getCapacidadeMaxima());
        assertEquals(TipoQuarto.UTI, alterado.getTipo());
        assertEquals(1, alterado.getVagasDisponiveis());
        assertEquals(alterado, cenario.quartos.buscar(quarto.getId()));
    }

    @Test
    void alteracaoForaDaRegraDoTipoEhRecusadaSemMudarOQuarto() {
        Quarto quarto = cenario.quarto("102", 2);

        assertThrows(TipoQuartoIncompativelException.class,
                () -> cenario.quartos.atualizar(quarto.getId(), quarto("102", 2, TipoQuarto.ISOLAMENTO)));

        assertEquals(TipoQuarto.ENFERMARIA, quarto.getTipo());
        assertEquals(2, quarto.getCapacidadeMaxima());
    }

    @Test
    void alteracaoNaoPodeRepetirONumeroDeOutroQuarto() {
        cenario.quarto("103", 2);
        Quarto outro = cenario.quarto("104", 2);

        assertThrows(NumeroQuartoDuplicadoException.class,
                () -> cenario.quartos.atualizar(outro.getId(), quarto("103", 2, TipoQuarto.ENFERMARIA)));
        cenario.quartos.atualizar(outro.getId(), quarto("104", 3, TipoQuarto.ENFERMARIA));
        assertEquals(3, outro.getCapacidadeMaxima());
    }

    @Test
    void quartoComInternacaoAtivaNaoPodeSerAlteradoNemDesativado() {
        Quarto quarto = cenario.quarto("201", 2);
        Internacao internacao = cenario.internar(cenario.paciente("Ana"), clinica, quarto.getId(), entrada);

        QuartoOcupadoException erro = assertThrows(QuartoOcupadoException.class,
                () -> cenario.quartos.atualizar(quarto.getId(), quarto("201", 3, TipoQuarto.ENFERMARIA)));
        assertEquals("QUARTO_OCUPADO", erro.getCodigo());
        assertThrows(QuartoOcupadoException.class, () -> cenario.quartos.desativar(quarto.getId()));
        assertEquals(2, quarto.getCapacidadeMaxima());
        assertTrue(quarto.isAtivo());

        cenario.internacoes.registrarAlta(internacao.getId(), entrada.plusDays(1));
        cenario.quartos.atualizar(quarto.getId(), quarto("201", 3, TipoQuarto.ENFERMARIA));
        cenario.quartos.desativar(quarto.getId());
        assertFalse(quarto.isAtivo());
    }

    @Test
    void quartoDesativadoSaiDasListagensMasContinuaConsultavel() {
        Quarto desativado = cenario.quarto("301", 2);
        Quarto ativo = cenario.quarto("302", 2);

        cenario.quartos.desativar(desativado.getId());

        assertEquals(SituacaoQuarto.DESATIVADO, cenario.quartos.buscar(desativado.getId()).getSituacao());
        assertEquals(0, desativado.getVagasDisponiveis());
        assertFalse(cenario.quartos.listar(null, null, null).contains(desativado));
        assertTrue(cenario.quartos.listar(null, null, null).contains(ativo));
        assertFalse(cenario.quartos.listarDisponiveis(null, null).contains(desativado));
        assertTrue(cenario.quartos.listar(SituacaoQuarto.DESATIVADO, null, null).contains(desativado));
        OcupacaoQuartosResponse ocupacao = cenario.indicadores.ocupacaoQuartos();
        assertEquals(1, ocupacao.getTotal());
        assertFalse(ocupacao.getPorSituacao().containsKey(SituacaoQuarto.DESATIVADO));
    }

    @Test
    void quartoDesativadoNaoRecebeInternacaoNemTransferencia() {
        Quarto desativado = cenario.quarto("401", 2);
        Quarto origem = cenario.quarto("402", 2);
        cenario.quartos.desativar(desativado.getId());
        Long ana = cenario.paciente("Ana");

        assertThrows(QuartoIndisponivelException.class,
                () -> cenario.internar(ana, clinica, desativado.getId(), entrada));
        Internacao internacao = cenario.internar(ana, clinica, origem.getId(), entrada);
        assertThrows(QuartoIndisponivelException.class,
                () -> cenario.internacoes.transferir(internacao.getId(), desativado.getId()));
        assertEquals(0, desativado.getOcupacaoAtual());
        assertEquals(1, origem.getOcupacaoAtual());
    }

    @Test
    void quartoInexistenteNaoPodeSerAlteradoNemDesativado() {
        assertThrows(RecursoNaoEncontradoException.class,
                () -> cenario.quartos.atualizar(99L, quarto("999", 2, TipoQuarto.ENFERMARIA)));
        assertThrows(RecursoNaoEncontradoException.class, () -> cenario.quartos.desativar(99L));
    }
}
