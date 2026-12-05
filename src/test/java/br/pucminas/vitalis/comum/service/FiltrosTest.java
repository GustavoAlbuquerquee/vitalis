package br.pucminas.vitalis.comum.service;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.function.Predicate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FiltrosTest {

    private static final class Item {
        private final String nome;
        private final String grupo;
        private final LocalDate data;

        private Item(String nome, String grupo, LocalDate data) {
            this.nome = nome;
            this.grupo = grupo;
            this.data = data;
        }

        String getNome() { return nome; }
        String getGrupo() { return grupo; }
        LocalDate getData() { return data; }
    }

    private final List<Item> itens = Arrays.asList(
            new Item("c", "A", LocalDate.of(2030, 1, 3)),
            new Item("a", "B", LocalDate.of(2030, 1, 1)),
            new Item("b", "A", LocalDate.of(2030, 1, 2)),
            new Item("d", "C", LocalDate.of(2030, 2, 1)));

    @Test
    void criterioComValorNuloNaoFiltra() {
        Predicate<Item> criterio = Filtros.igual(Item::getGrupo, null);
        assertEquals(4, Filtros.contar(itens, criterio));
    }

    @Test
    void criteriosSeCombinamSemMetodoPorCampo() {
        Predicate<Item> criterio = Filtros.<Item, String>igual(Item::getGrupo, "A")
                .and(Filtros.entre(Item::getData, LocalDate.of(2030, 1, 2), LocalDate.of(2030, 1, 31)));
        List<String> nomes = Filtros.aplicar(itens, criterio, Comparator.comparing(Item::getNome), Item::getNome);
        assertEquals(Arrays.asList("b", "c"), nomes);
    }

    @Test
    void ordenacaoEProjecaoSaoComportamentosRecebidos() {
        List<String> decrescente = Filtros.aplicar(itens, Filtros.todos(),
                Comparator.comparing(Item::getData).reversed(), Function.<Item>identity().andThen(Item::getNome));
        assertEquals(Arrays.asList("d", "c", "b", "a"), decrescente);
    }

    @Test
    void contagemAgrupadaUsaFuncaoDeAgrupamento() {
        Map<String, Long> porGrupo = Filtros.contarPor(itens, Filtros.todos(), Item::getGrupo);
        assertEquals(2L, porGrupo.get("A"));
        assertEquals(1L, porGrupo.get("B"));
        assertEquals(1L, porGrupo.get("C"));

        Map<Integer, Long> porMes = Filtros.contarPor(itens, Filtros.<Item, String>igual(Item::getGrupo, "A").negate(),
                item -> item.getData().getMonthValue());
        assertEquals(1L, porMes.get(1));
        assertEquals(1L, porMes.get(2));
    }

    @Test
    void periodoAbertoAceitaLimitesNulos() {
        assertEquals(4, Filtros.contar(itens, Filtros.entre(Item::getData, null, null)));
        assertEquals(1, Filtros.contar(itens, Filtros.entre(Item::getData, LocalDate.of(2030, 2, 1), null)));
        assertTrue(Filtros.contar(itens, Filtros.entre(Item::getData, null, LocalDate.of(2029, 12, 31))) == 0);
    }
}
