package br.pucminas.vitalis.comum.repository;

import java.util.Collections;
import java.util.List;

public interface Armazem<R> {

    R salvar(R registro);

    List<R> todos();

    static <R> Armazem<R> volatil() {
        return new Armazem<R>() {
            @Override
            public R salvar(R registro) {
                return registro;
            }

            @Override
            public List<R> todos() {
                return Collections.emptyList();
            }
        };
    }
}
