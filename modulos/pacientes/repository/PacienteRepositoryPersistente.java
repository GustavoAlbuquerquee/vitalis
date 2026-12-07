package br.pucminas.vitalis.pacientes.repository;

import br.pucminas.vitalis.pacientes.model.Paciente;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public class PacienteRepositoryPersistente implements PacienteRepository {

    private final PacienteRepositoryEmMemoria memoria = new PacienteRepositoryEmMemoria();
    private final PacienteRegistroRepository banco;

    public PacienteRepositoryPersistente(PacienteRegistroRepository banco) {
        this.banco = banco;
        banco.todos().forEach(registro -> memoria.salvar(registro.paraModelo()));
    }

    @Override
    public synchronized Paciente salvar(Paciente paciente) {
        Paciente salvo = memoria.salvar(paciente);
        banco.salvar(PacienteRegistro.de(salvo));
        return salvo;
    }

    @Override
    public Optional<Paciente> buscarPorId(Long id) {
        return memoria.buscarPorId(id);
    }

    @Override
    public Optional<Paciente> buscarPorCpf(String cpf) {
        return memoria.buscarPorCpf(cpf);
    }

    @Override
    public boolean existePorCpf(String cpf) {
        return memoria.existePorCpf(cpf);
    }

    @Override
    public List<Paciente> listar(String nome, String cpf, boolean ativo) {
        return memoria.listar(nome, cpf, ativo);
    }

    @Override
    public synchronized void remover(Long id) {
        memoria.remover(id);
        banco.deleteById(id);
    }
}
