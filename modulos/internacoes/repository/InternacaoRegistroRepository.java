package br.pucminas.vitalis.internacoes.repository;

import br.pucminas.vitalis.comum.repository.Armazem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InternacaoRegistroRepository extends JpaRepository<InternacaoRegistro, Long>, Armazem<InternacaoRegistro> {

    @Override
    default InternacaoRegistro salvar(InternacaoRegistro registro) {
        return save(registro);
    }

    @Override
    default List<InternacaoRegistro> todos() {
        return findAll();
    }
}
