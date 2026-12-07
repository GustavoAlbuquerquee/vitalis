package br.pucminas.vitalis.internacoes;

import br.pucminas.vitalis.Cenario;
import br.pucminas.vitalis.comum.service.RecursoNaoEncontradoException;
import br.pucminas.vitalis.comum.service.TransicaoInvalidaException;
import br.pucminas.vitalis.internacoes.dto.HistoricoInternacaoResponse;
import br.pucminas.vitalis.internacoes.model.Internacao;
import br.pucminas.vitalis.internacoes.model.StatusInternacao;
import br.pucminas.vitalis.quartos.model.Quarto;
import br.pucminas.vitalis.quartos.model.SituacaoQuarto;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CancelamentoInternacaoTest {

    private final Cenario cenario = new Cenario();
    private final Long clinica = cenario.clinico("Dra. Helena");
    private final LocalDateTime entrada = LocalDateTime.of(2030, 1, 2, 8, 0);

    @Test
    void cancelamentoLiberaAVagaEPreservaORegistro() {
        Quarto quarto = cenario.quarto("201", 1);
        Long ana = cenario.paciente("Ana");
        Internacao internacao = cenario.internar(ana, clinica, quarto.getId(), entrada);
        assertEquals(SituacaoQuarto.OCUPADO, quarto.getSituacao());

        Internacao cancelada = cenario.internacoes.cancelar(internacao.getId());

        assertEquals(StatusInternacao.CANCELADA, cancelada.getStatus());
        assertEquals(entrada, cancelada.getDataEfetivaAlta());
        assertEquals(0, quarto.getOcupacaoAtual());
        assertEquals(SituacaoQuarto.DISPONIVEL, quarto.getSituacao());
        assertTrue(cenario.quartos.listarDisponiveis(null, null).contains(quarto));
        List<HistoricoInternacaoResponse> historico = cenario.internacoes.historico(ana);
        assertEquals(1, historico.size());
        assertEquals(StatusInternacao.CANCELADA, historico.get(0).getStatus());
        assertEquals(1, cenario.internacoes.listar(StatusInternacao.CANCELADA, quarto.getId(), null).size());
    }

    @Test
    void vagaLiberadaPeloCancelamentoRecebeOutroPacienteEOMesmoPacientePodeVoltar() {
        Quarto quarto = cenario.quarto("202", 1);
        Long ana = cenario.paciente("Ana");
        Internacao internacao = cenario.internar(ana, clinica, quarto.getId(), entrada);
        cenario.internacoes.cancelar(internacao.getId());

        Internacao nova = cenario.internar(ana, clinica, quarto.getId(), entrada.plusHours(2));

        assertEquals(StatusInternacao.ATIVA, nova.getStatus());
        assertEquals(1, quarto.getOcupacaoAtual());
    }

    @Test
    void pacienteSoContaComoInternadoEnquantoHaInternacaoAtiva() {
        Quarto primeiro = cenario.quarto("203", 1);
        Quarto segundo = cenario.quarto("204", 1);
        Long ana = cenario.paciente("Ana");
        Long bruno = cenario.paciente("Bruno");
        assertFalse(cenario.internacoes.possuiInternacaoAtiva(ana));

        Internacao internacao = cenario.internar(ana, clinica, primeiro.getId(), LocalDateTime.now().minusDays(1));
        assertTrue(cenario.internacoes.possuiInternacaoAtiva(ana));
        assertFalse(cenario.internacoes.possuiInternacaoAtiva(bruno));

        Internacao transferida = cenario.internacoes.transferir(internacao.getId(), segundo.getId());
        assertTrue(cenario.internacoes.possuiInternacaoAtiva(ana), "a transferência mantém o paciente internado");

        cenario.internacoes.cancelar(transferida.getId());
        assertFalse(cenario.internacoes.possuiInternacaoAtiva(ana));
    }

    @Test
    void somenteInternacaoAtivaPodeSerCancelada() {
        Quarto origem = cenario.quarto("301", 2);
        Quarto destino = cenario.quarto("302", 2);
        Internacao comAlta = cenario.internar(cenario.paciente("Ana"), clinica, origem.getId(), entrada);
        cenario.internacoes.registrarAlta(comAlta.getId(), entrada.plusDays(1));
        Internacao transferida = cenario.internar(cenario.paciente("Bruno"), clinica, origem.getId(),
                LocalDateTime.now().minusDays(1));
        Internacao atual = cenario.internacoes.transferir(transferida.getId(), destino.getId());
        cenario.internacoes.cancelar(atual.getId());

        assertThrows(TransicaoInvalidaException.class, () -> cenario.internacoes.cancelar(comAlta.getId()));
        assertThrows(TransicaoInvalidaException.class, () -> cenario.internacoes.cancelar(transferida.getId()));
        assertThrows(TransicaoInvalidaException.class, () -> cenario.internacoes.cancelar(atual.getId()));
        assertEquals(StatusInternacao.ALTA_CONCEDIDA, comAlta.getStatus());
        assertEquals(StatusInternacao.TRANSFERIDA, transferida.getStatus());
        assertEquals(0, origem.getOcupacaoAtual());
        assertEquals(0, destino.getOcupacaoAtual());
    }

    @Test
    void cancelamentoRegistraOMomentoQuandoAEntradaJaOcorreu() {
        Quarto quarto = cenario.quarto("401", 2);
        LocalDateTime passado = LocalDateTime.now().minusDays(1);
        Internacao internacao = cenario.internar(cenario.paciente("Ana"), clinica, quarto.getId(), passado);

        Internacao cancelada = cenario.internacoes.cancelar(internacao.getId());

        assertTrue(cancelada.getDataEfetivaAlta().isAfter(passado));
    }

    @Test
    void internacaoInexistenteNaoPodeSerCancelada() {
        assertThrows(RecursoNaoEncontradoException.class, () -> cenario.internacoes.cancelar(99L));
    }
}
