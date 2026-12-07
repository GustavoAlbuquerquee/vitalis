package br.pucminas.vitalis.comum.model;

import java.time.LocalDateTime;
import java.util.Objects;
import java.util.function.Function;

/** Os parâmetros preservam os tipos concretos sem criar dependências entre módulos. */
public abstract class Atendimento<P extends Pessoa, R extends Pessoa> {
    private final Long id;
    private final P paciente;
    private final R profissional;
    private final LocalDateTime criadoEm;
    private String observacoes;

    protected Atendimento(Long id, P paciente, R profissional, LocalDateTime criadoEm) {
        Campos.exigir(id != null && id > 0, "Identificador deve ser positivo");
        Campos.exigir(paciente != null && profissional != null,
                "Paciente e profissional são obrigatórios");
        Campos.exigir(criadoEm != null, "Momento de criação é obrigatório");
        this.id = id;
        this.paciente = paciente;
        this.profissional = profissional;
        this.criadoEm = criadoEm;
    }

    public abstract LocalDateTime getInicio();
    public abstract LocalDateTime getFim();
    public abstract void validarCondicoes();
    public abstract String getModalidadeAtendimento();
    public abstract String getSituacaoAtendimento();

    public final boolean conflitaCom(Atendimento<?, ?> outro) {
        return conflitaCom(outro, atendimento -> atendimento.profissional.getId());
    }

    public final boolean conflitaCom(Atendimento<?, ?> outro, Function<Atendimento<?, ?>, ?> recurso) {
        Campos.exigir(outro != null, "Atendimento para comparação é obrigatório");
        Campos.exigir(recurso != null, "Recurso para comparação é obrigatório");
        Object meuRecurso = recurso.apply(this);
        return meuRecurso != null && ocupaAgenda() && outro.ocupaAgenda()
                && Objects.equals(meuRecurso, recurso.apply(outro))
                && sobrepoe(outro);
    }

    public final boolean sobrepoe(Atendimento<?, ?> outro) {
        return sobrepoe(outro.getInicio(), outro.getFim());
    }

    public final boolean sobrepoe(LocalDateTime inicio, LocalDateTime fim) {
        return getInicio().isBefore(fim) && inicio.isBefore(getFim());
    }

    public boolean ocupaAgenda() { return true; }
    public String getLocalReservado() { return null; }
    public Long getId() { return id; }
    public P getPaciente() { return paciente; }
    public R getProfissional() { return profissional; }
    public LocalDateTime getCriadoEm() { return criadoEm; }
    public String getObservacoes() { return observacoes; }
    protected final void definirObservacoes(String observacoes) { this.observacoes = observacoes; }
}
