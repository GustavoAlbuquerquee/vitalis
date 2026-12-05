package br.pucminas.vitalis.internacoes;

import br.pucminas.vitalis.Cenario;
import br.pucminas.vitalis.comum.service.PacienteJaInternadoException;
import br.pucminas.vitalis.comum.service.QuartoSemVagasException;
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
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class OcupacaoInternacaoTest {

    private final Cenario cenario = new Cenario();
    private final Long clinica = cenario.clinico("Dra. Helena");
    private final LocalDateTime entrada = LocalDateTime.of(2030, 1, 2, 8, 0);

    @Test
    void cadaInternacaoConsomeUmaVagaDoQuarto() {
        Quarto quarto = cenario.quarto("101", 3);
        assertEquals(3, quarto.getVagasDisponiveis());

        cenario.internar(cenario.paciente("Ana"), clinica, quarto.getId(), entrada);

        assertEquals(2, quarto.getVagasDisponiveis());
        assertEquals(1, quarto.getOcupacaoAtual());
        assertTrue(quarto.estaDisponivel());
    }

    @Test
    void quartoSemVagasRecusaInternacaoComExcecaoPersonalizada() {
        Quarto quarto = cenario.quarto("201", 1);
        cenario.internar(cenario.paciente("Ana"), clinica, quarto.getId(), entrada);
        Long bruno = cenario.paciente("Bruno");

        QuartoSemVagasException erro = assertThrows(QuartoSemVagasException.class,
                () -> cenario.internar(bruno, clinica, quarto.getId(), entrada));

        assertEquals("201", erro.getNumeroQuarto());
        assertEquals(1, erro.getCapacidadeMaxima());
        assertTrue(cenario.internacoes.listar(null, null, bruno).isEmpty());
    }

    @Test
    void ocupacaoNuncaUltrapassaCapacidadeMaxima() {
        Quarto quarto = cenario.quarto("102", 2);
        cenario.internar(cenario.paciente("Ana"), clinica, quarto.getId(), entrada);
        cenario.internar(cenario.paciente("Bruno"), clinica, quarto.getId(), entrada);

        for (int tentativa = 0; tentativa < 3; tentativa++) {
            Long outro = cenario.paciente("Excedente " + tentativa);
            assertThrows(QuartoSemVagasException.class,
                    () -> cenario.internar(outro, clinica, quarto.getId(), entrada));
        }

        assertEquals(quarto.getCapacidadeMaxima(), quarto.getOcupacaoAtual());
        assertEquals(0, quarto.getVagasDisponiveis());
        assertEquals(SituacaoQuarto.OCUPADO, quarto.getSituacao());
    }

    @Test
    void altaAtualizaDisponibilidadeDoQuarto() {
        Quarto quarto = cenario.quarto("301", 1);
        Internacao internacao = cenario.internar(cenario.paciente("Ana"), clinica, quarto.getId(), entrada);
        assertFalse(cenario.quartos.listarDisponiveis(null, null).contains(quarto));

        cenario.internacoes.registrarAlta(internacao.getId(), entrada.plusDays(2));

        assertEquals(SituacaoQuarto.DISPONIVEL, quarto.getSituacao());
        assertEquals(1, quarto.getVagasDisponiveis());
        assertTrue(cenario.quartos.listarDisponiveis(null, null).contains(quarto));
        Long bruno = cenario.paciente("Bruno");
        cenario.internar(bruno, clinica, quarto.getId(), entrada.plusDays(2));
        assertEquals(1, quarto.getOcupacaoAtual());
    }

    @Test
    void pacienteNaoPodeTerInternacoesSimultaneas() {
        Quarto primeiro = cenario.quarto("401", 2);
        Quarto segundo = cenario.quarto("402", 2);
        Long ana = cenario.paciente("Ana");
        cenario.internar(ana, clinica, primeiro.getId(), entrada);

        assertThrows(PacienteJaInternadoException.class,
                () -> cenario.internar(ana, clinica, segundo.getId(), entrada.plusHours(1)));
        assertThrows(PacienteJaInternadoException.class,
                () -> cenario.internar(ana, clinica, primeiro.getId(), entrada.plusHours(1)));

        assertEquals(1, primeiro.getOcupacaoAtual());
        assertEquals(0, segundo.getOcupacaoAtual());
    }

    @Test
    void pacienteComAltaPodeSerInternadoNovamente() {
        Quarto quarto = cenario.quarto("501", 2);
        Long ana = cenario.paciente("Ana");
        Internacao primeira = cenario.internar(ana, clinica, quarto.getId(), entrada);
        cenario.internacoes.registrarAlta(primeira.getId(), entrada.plusDays(1));

        Internacao segunda = cenario.internar(ana, clinica, quarto.getId(), entrada.plusDays(5));

        assertEquals(StatusInternacao.ATIVA, segunda.getStatus());
        assertEquals(1, quarto.getOcupacaoAtual());
    }

    @Test
    void historicoRegistraEntradaSaidaEQuartoDeCadaInternacao() {
        Quarto enfermaria = cenario.quarto("601", 2);
        Quarto apartamento = cenario.quarto("602", 1);
        Long ana = cenario.paciente("Ana");
        Internacao primeira = cenario.internar(ana, clinica, enfermaria.getId(), entrada);
        cenario.internacoes.registrarAlta(primeira.getId(), entrada.plusDays(2));
        cenario.internar(ana, clinica, apartamento.getId(), entrada.plusDays(10));

        List<HistoricoInternacaoResponse> historico = cenario.internacoes.historico(ana);

        assertEquals(2, historico.size());
        assertEquals("601", historico.get(0).getQuartoNumero());
        assertEquals(entrada, historico.get(0).getEntrada());
        assertEquals(entrada.plusDays(2), historico.get(0).getSaida());
        assertEquals(StatusInternacao.ALTA_CONCEDIDA, historico.get(0).getStatus());
        assertEquals("602", historico.get(1).getQuartoNumero());
        assertNull(historico.get(1).getSaida());
        assertEquals(StatusInternacao.ATIVA, historico.get(1).getStatus());
    }
}
