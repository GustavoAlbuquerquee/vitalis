package br.pucminas.vitalis.quartos.repository;

import br.pucminas.vitalis.comum.repository.Armazem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuartoRegistroRepository extends JpaRepository<QuartoRegistro, Long>, Armazem<QuartoRegistro> {

    @Override
    default QuartoRegistro salvar(QuartoRegistro registro) {
        return save(registro);
    }

    @Override
    default List<QuartoRegistro> todos() {
        return findAll();
    }
}
