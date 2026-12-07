package br.pucminas.vitalis.procedimentos;

import br.pucminas.vitalis.comum.model.EstadoTransicionavel;
import br.pucminas.vitalis.comum.model.Transicoes;
import br.pucminas.vitalis.comum.service.TransicaoInvalidaException;
import br.pucminas.vitalis.procedimentos.model.StatusProcedimento;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class StatusProcedimentoTest {

    static Stream<Arguments> transicoes() {
        Set<String> permitidas = new HashSet<>(Arrays.asList("AGENDADO:EM_ANDAMENTO", "AGENDADO:CANCELADO",
                "EM_ANDAMENTO:CONCLUIDO", "EM_ANDAMENTO:CANCELADO"));
        return Arrays.stream(StatusProcedimento.values()).flatMap(de ->
                Arrays.stream(StatusProcedimento.values()).map(para ->
                        Arguments.of(de, para, permitidas.contains(de + ":" + para))));
    }

    @ParameterizedTest
    @MethodSource("transicoes")
    void cobreTodasAs16Combinacoes(StatusProcedimento de, StatusProcedimento para, boolean permitida) {
        assertEquals(permitida, de.permite(para));
        if (permitida) {
            assertEquals(para, Transicoes.validar(de, para));
        } else {
            assertThrows(TransicaoInvalidaException.class, () -> Transicoes.validar(de, para));
        }
    }

    @Test
    void statusDoProcedimentoUsaAMesmaAbstracaoDosEstadosDaConsulta() {
        assertTrue(EstadoTransicionavel.class.isAssignableFrom(StatusProcedimento.class));
    }
}
