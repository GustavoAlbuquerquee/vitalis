package br.pucminas.vitalis.quartos.model;

import br.pucminas.vitalis.comum.service.QuartoOcupadoException;
import br.pucminas.vitalis.comum.service.QuartoSemVagasException;
import br.pucminas.vitalis.comum.service.QuartoIndisponivelException;
import com.fasterxml.jackson.annotation.JsonIgnore;

import java.util.Collections;
import java.util.HashSet;
import java.util.Set;

public class Quarto {

    private Long id;
    private String numero;
    private int andar;
    private int capacidadeMaxima;
    private TipoQuarto tipo;
    private SituacaoQuarto bloqueio;
    private boolean ativo = true;
    private final Set<Long> internacoesAtivas = new HashSet<>();

    public Quarto(Long id, String numero, int andar, int capacidadeMaxima, TipoQuarto tipo) {
        validarDados(numero, capacidadeMaxima, tipo);
        this.id = id;
        this.numero = numero;
        this.andar = andar;
        this.capacidadeMaxima = capacidadeMaxima;
        this.tipo = tipo;
    }

    private static void validarDados(String numero, int capacidadeMaxima, TipoQuarto tipo) {
        if (numero == null || numero.trim().isEmpty() || capacidadeMaxima < 1 || tipo == null) {
            throw new IllegalArgumentException("Número, capacidade positiva e tipo são obrigatórios");
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNumero() {
        return numero;
    }

    public int getAndar() {
        return andar;
    }

    public int getCapacidadeMaxima() {
        return capacidadeMaxima;
    }

    public TipoQuarto getTipo() {
        return tipo;
    }

    public SituacaoQuarto getBloqueio() {
        return bloqueio;
    }

    public synchronized boolean isAtivo() {
        return ativo;
    }

    public synchronized int getOcupacaoAtual() {
        return internacoesAtivas.size();
    }

    public synchronized int getVagasDisponiveis() {
        return ativo && bloqueio == null ? capacidadeMaxima - getOcupacaoAtual() : 0;
    }

    public synchronized SituacaoQuarto getSituacao() {
        if (!ativo) {
            return SituacaoQuarto.DESATIVADO;
        }
        if (bloqueio != null) {
            return bloqueio;
        }
        return getOcupacaoAtual() >= capacidadeMaxima
                ? SituacaoQuarto.OCUPADO : SituacaoQuarto.DISPONIVEL;
    }

    @JsonIgnore
    public synchronized Set<Long> getInternacoesAtivas() {
        return Collections.unmodifiableSet(internacoesAtivas);
    }

    public synchronized boolean estaDisponivel() {
        return ativo && bloqueio == null && getOcupacaoAtual() < capacidadeMaxima;
    }

    public synchronized void ocupar(Long internacaoId) {
        if (!estaDisponivel()) {
            if (!ativo || bloqueio != null) {
                throw new QuartoIndisponivelException(numero);
            }
            throw new QuartoSemVagasException(numero, capacidadeMaxima);
        }
        if (!internacoesAtivas.add(internacaoId)) {
            throw new IllegalArgumentException("A internação já ocupa este quarto");
        }
    }

    public synchronized void liberar(Long internacaoId) {
        if (!internacoesAtivas.remove(internacaoId)) {
            throw new IllegalArgumentException("A internação não ocupa este quarto");
        }
    }

    public synchronized void definirBloqueio(SituacaoQuarto novoBloqueio) {
        if (novoBloqueio != null && novoBloqueio != SituacaoQuarto.MANUTENCAO
                && novoBloqueio != SituacaoQuarto.INTERDITADO) {
            throw new IllegalArgumentException("O bloqueio deve ser manutenção ou interdição");
        }
        if (novoBloqueio != null && !internacoesAtivas.isEmpty()) {
            throw new QuartoIndisponivelException(numero);
        }
        bloqueio = novoBloqueio;
    }

    public synchronized void redefinir(String numero, int andar, int capacidadeMaxima, TipoQuarto tipo) {
        exigirDesocupado();
        validarDados(numero, capacidadeMaxima, tipo);
        this.numero = numero;
        this.andar = andar;
        this.capacidadeMaxima = capacidadeMaxima;
        this.tipo = tipo;
    }

    public synchronized void desativar() {
        exigirDesocupado();
        ativo = false;
    }

    private void exigirDesocupado() {
        if (!internacoesAtivas.isEmpty()) {
            throw new QuartoOcupadoException(numero);
        }
    }
}
