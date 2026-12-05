package br.pucminas.vitalis.comum.service;

import java.time.LocalDate;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;

public final class Filtros {

    private Filtros() { }

    public static <T> Predicate<T> todos() {
        return item -> true;
    }

    public static <T, V> Predicate<T> igual(Function<? super T, ? extends V> atributo, V valor) {
        if (valor == null) {
            return todos();
        }
        return item -> valor.equals(atributo.apply(item));
    }

    public static <T> Predicate<T> entre(Function<? super T, LocalDate> data, LocalDate inicio, LocalDate fim) {
        return item -> {
            LocalDate valor = data.apply(item);
            return valor != null
                    && (inicio == null || !valor.isBefore(inicio))
                    && (fim == null || !valor.isAfter(fim));
        };
    }

    public static <T, R> List<R> aplicar(Collection<? extends T> itens, Predicate<? super T> criterio,
                                         Comparator<? super T> ordem, Function<? super T, ? extends R> projecao) {
        return itens.stream()
                .filter(criterio)
                .sorted(ordem)
                .map(projecao)
                .collect(Collectors.toList());
    }

    public static <T> long contar(Collection<? extends T> itens, Predicate<? super T> criterio) {
        return itens.stream().filter(criterio).count();
    }

    public static <T, K extends Comparable<? super K>> Map<K, Long> contarPor(
            Collection<? extends T> itens, Predicate<? super T> criterio, Function<? super T, ? extends K> agrupador) {
        return itens.stream()
                .filter(criterio)
                .collect(Collectors.groupingBy(agrupador, TreeMap::new, Collectors.counting()));
    }
}
