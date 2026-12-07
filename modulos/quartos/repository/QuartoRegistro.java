package br.pucminas.vitalis.quartos.repository;

import br.pucminas.vitalis.quartos.model.Quarto;
import br.pucminas.vitalis.quartos.model.SituacaoQuarto;
import br.pucminas.vitalis.quartos.model.TipoQuarto;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.EnumType;
import javax.persistence.Enumerated;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "quarto")
public class QuartoRegistro {

    @Id
    private Long id;
    @Column(nullable = false, unique = true, length = 20)
    private String numero;
    private int andar;
    @Column(name = "capacidade_maxima", nullable = false)
    private int capacidadeMaxima;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TipoQuarto tipo;
    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private SituacaoQuarto bloqueio;
    private Boolean ativo;

    protected QuartoRegistro() {
    }

    public static QuartoRegistro de(Quarto quarto) {
        QuartoRegistro registro = new QuartoRegistro();
        registro.id = quarto.getId();
        registro.numero = quarto.getNumero();
        registro.andar = quarto.getAndar();
        registro.capacidadeMaxima = quarto.getCapacidadeMaxima();
        registro.tipo = quarto.getTipo();
        registro.bloqueio = quarto.getBloqueio();
        registro.ativo = quarto.isAtivo();
        return registro;
    }

    public Quarto paraModelo() {
        Quarto quarto = new Quarto(id, numero, andar, capacidadeMaxima, tipo);
        quarto.definirBloqueio(bloqueio);
        if (Boolean.FALSE.equals(ativo)) {
            quarto.desativar();
        }
        return quarto;
    }

    public Long getId() {
        return id;
    }
}
