package br.pucminas.vitalis.pacientes.repository;

import br.pucminas.vitalis.comum.model.Endereco;
import br.pucminas.vitalis.comum.model.UF;
import br.pucminas.vitalis.pacientes.model.Paciente;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.EnumType;
import javax.persistence.Enumerated;
import javax.persistence.Id;
import javax.persistence.Table;
import java.time.LocalDate;

@Entity
@Table(name = "paciente")
public class PacienteRegistro {

    @Id
    private Long id;
    @Column(nullable = false, length = 120)
    private String nome;
    @Column(nullable = false, unique = true, length = 11)
    private String cpf;
    @Column(name = "data_nascimento")
    private LocalDate dataNascimento;
    @Column(length = 20)
    private String telefone;
    @Column(length = 160)
    private String email;
    private boolean ativo;
    @Column(name = "endereco_logradouro")
    private String logradouro;
    @Column(name = "endereco_numero")
    private String numero;
    @Column(name = "endereco_complemento")
    private String complemento;
    @Column(name = "endereco_bairro")
    private String bairro;
    @Column(name = "endereco_cidade")
    private String cidade;
    @Enumerated(EnumType.STRING)
    @Column(name = "endereco_uf", length = 2)
    private UF uf;
    @Column(name = "endereco_cep", length = 8)
    private String cep;

    protected PacienteRegistro() {
    }

    public static PacienteRegistro de(Paciente paciente) {
        PacienteRegistro registro = new PacienteRegistro();
        registro.id = paciente.getId();
        registro.nome = paciente.getNome();
        registro.cpf = paciente.getCpf();
        registro.dataNascimento = paciente.getDataNascimento();
        registro.telefone = paciente.getTelefone();
        registro.email = paciente.getEmail();
        registro.ativo = paciente.isAtivo();
        Endereco endereco = paciente.getEndereco();
        if (endereco != null) {
            registro.logradouro = endereco.getLogradouro();
            registro.numero = endereco.getNumero();
            registro.complemento = endereco.getComplemento();
            registro.bairro = endereco.getBairro();
            registro.cidade = endereco.getCidade();
            registro.uf = endereco.getUf();
            registro.cep = endereco.getCep();
        }
        return registro;
    }

    public Paciente paraModelo() {
        Endereco endereco = logradouro == null ? null
                : new Endereco(logradouro, numero, complemento, bairro, cidade, uf, cep);
        Paciente paciente = new Paciente(nome, cpf, dataNascimento, telefone, email, endereco);
        paciente.setId(id);
        paciente.setAtivo(ativo);
        return paciente;
    }
}
