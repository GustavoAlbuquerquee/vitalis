package br.pucminas.vitalis.profissionais.repository;

import br.pucminas.vitalis.profissionais.model.Cirurgiao;
import br.pucminas.vitalis.profissionais.model.ClinicoGeral;
import br.pucminas.vitalis.profissionais.model.Encaminhamento;
import br.pucminas.vitalis.profissionais.model.Especialidade;
import br.pucminas.vitalis.profissionais.model.Especialista;
import br.pucminas.vitalis.profissionais.model.ProfissionalSaude;
import br.pucminas.vitalis.profissionais.model.TipoProfissional;

import javax.persistence.CollectionTable;
import javax.persistence.Column;
import javax.persistence.ElementCollection;
import javax.persistence.Entity;
import javax.persistence.EnumType;
import javax.persistence.Enumerated;
import javax.persistence.FetchType;
import javax.persistence.Id;
import javax.persistence.JoinColumn;
import javax.persistence.OrderColumn;
import javax.persistence.Table;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Entity
@Table(name = "profissional")
public class ProfissionalRegistro {

    @Id
    private Long id;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TipoProfissional tipo;
    @Column(nullable = false, length = 120)
    private String nome;
    @Column(name = "registro_profissional", nullable = false, unique = true, length = 40)
    private String registroProfissional;
    @Column(length = 20)
    private String telefone;
    @Column(length = 160)
    private String email;
    private boolean ativo;
    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Especialidade especialidade;
    @Column(name = "area_cirurgica", length = 120)
    private String areaCirurgica;
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "disponibilidade", joinColumns = @JoinColumn(name = "profissional_id"))
    @OrderColumn(name = "ordem")
    private List<DisponibilidadeRegistro> disponibilidades = new ArrayList<>();
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "encaminhamento", joinColumns = @JoinColumn(name = "clinico_geral_id"))
    @OrderColumn(name = "ordem")
    private List<EncaminhamentoRegistro> encaminhamentos = new ArrayList<>();

    protected ProfissionalRegistro() {
    }

    public static ProfissionalRegistro de(ProfissionalSaude profissional, List<Encaminhamento> encaminhamentos) {
        ProfissionalRegistro registro = new ProfissionalRegistro();
        registro.id = profissional.getId();
        registro.tipo = TipoProfissional.valueOf(profissional.getTipo());
        registro.nome = profissional.getNome();
        registro.registroProfissional = profissional.getRegistroProfissional();
        registro.telefone = profissional.getTelefone();
        registro.email = profissional.getEmail();
        registro.ativo = profissional.isAtivo();
        if (profissional instanceof Especialista) {
            registro.especialidade = ((Especialista) profissional).getEspecialidade();
        }
        if (profissional instanceof Cirurgiao) {
            registro.areaCirurgica = ((Cirurgiao) profissional).getAreaCirurgica();
        }
        registro.disponibilidades = profissional.getDisponibilidades().stream()
                .map(DisponibilidadeRegistro::de)
                .collect(Collectors.toList());
        registro.encaminhamentos = encaminhamentos.stream()
                .map(EncaminhamentoRegistro::de)
                .collect(Collectors.toList());
        return registro;
    }

    public ProfissionalSaude paraModelo() {
        ProfissionalSaude profissional;
        if (tipo == TipoProfissional.ESPECIALISTA) {
            profissional = new Especialista(id, nome, registroProfissional, telefone, email, ativo, especialidade);
        } else if (tipo == TipoProfissional.CIRURGIAO) {
            profissional = new Cirurgiao(id, nome, registroProfissional, telefone, email, ativo, areaCirurgica);
        } else {
            profissional = new ClinicoGeral(id, nome, registroProfissional, telefone, email, ativo);
        }
        disponibilidades.forEach(disponibilidade -> profissional.adicionarDisponibilidade(disponibilidade.paraModelo()));
        return profissional;
    }

    public List<Encaminhamento> encaminhamentosDoModelo() {
        return encaminhamentos.stream()
                .map(encaminhamento -> encaminhamento.paraModelo(id))
                .collect(Collectors.toList());
    }

    public Long getId() {
        return id;
    }
}
