package br.pucminas.vitalis.quartos;

import br.pucminas.vitalis.comum.service.TipoQuartoIncompativelException;
import br.pucminas.vitalis.quartos.dto.QuartoRequest;
import br.pucminas.vitalis.quartos.model.Quarto;
import br.pucminas.vitalis.quartos.model.TipoQuarto;
import br.pucminas.vitalis.quartos.service.QuartoService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TipoQuartoTest {

    private final QuartoService quartos = new QuartoService();

    @ParameterizedTest
    @CsvSource({"ENFERMARIA, 2, 6", "APARTAMENTO, 1, 2", "UTI, 1, 1", "ISOLAMENTO, 1, 1"})
    void cadaTipoDefineSuaFaixaDeLeitos(TipoQuarto tipo, int minima, int maxima) {
        assertEquals(minima, tipo.getCapacidadeMinima());
        assertEquals(maxima, tipo.getCapacidadeMaxima());
        assertTrue(tipo.admiteCapacidade(minima));
        assertTrue(tipo.admiteCapacidade(maxima));
        assertFalse(tipo.admiteCapacidade(minima - 1));
        assertFalse(tipo.admiteCapacidade(maxima + 1));
    }

    @ParameterizedTest
    @CsvSource({"ENFERMARIA, 2", "ENFERMARIA, 6", "APARTAMENTO, 1", "APARTAMENTO, 2", "UTI, 1", "ISOLAMENTO, 1"})
    void cadastraQuartoDentroDoLimiteDoTipo(TipoQuarto tipo, int capacidade) {
        Quarto quarto = quartos.cadastrar(quarto("Q-" + tipo + "-" + capacidade, capacidade, tipo));

        assertEquals(tipo, quarto.getTipo());
        assertEquals(capacidade, quarto.getVagasDisponiveis());
    }

    @ParameterizedTest
    @CsvSource({"ENFERMARIA, 1", "ENFERMARIA, 7", "APARTAMENTO, 3", "UTI, 2", "ISOLAMENTO, 2"})
    void recusaQuartoForaDoLimiteDoTipo(TipoQuarto tipo, int capacidade) {
        TipoQuartoIncompativelException erro = assertThrows(TipoQuartoIncompativelException.class,
                () -> quartos.cadastrar(quarto("Q-" + tipo, capacidade, tipo)));

        assertEquals(tipo.name(), erro.getTipo());
        assertEquals(capacidade, erro.getCapacidadeInformada());
        assertEquals("TIPO_QUARTO_INCOMPATIVEL", erro.getCodigo());
        assertTrue(quartos.todos().isEmpty());
    }

    @Test
    void mensagemExplicaOLimiteDoTipo() {
        TipoQuartoIncompativelException uti = assertThrows(TipoQuartoIncompativelException.class,
                () -> TipoQuarto.UTI.validarCapacidade(2));
        TipoQuartoIncompativelException enfermaria = assertThrows(TipoQuartoIncompativelException.class,
                () -> TipoQuarto.ENFERMARIA.validarCapacidade(8));

        assertEquals("O quarto do tipo UTI admite 1 leito, mas a capacidade informada foi 2", uti.getMessage());
        assertEquals("O quarto do tipo ENFERMARIA admite de 2 a 6 leitos, mas a capacidade informada foi 8",
                enfermaria.getMessage());
    }

    static QuartoRequest quarto(String numero, int capacidade, TipoQuarto tipo) {
        QuartoRequest request = new QuartoRequest();
        request.setNumero(numero);
        request.setAndar(3);
        request.setCapacidadeMaxima(capacidade);
        request.setTipo(tipo);
        return request;
    }
}
