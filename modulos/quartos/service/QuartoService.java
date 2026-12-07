package br.pucminas.vitalis.quartos.service;

import br.pucminas.vitalis.comum.repository.Armazem;
import br.pucminas.vitalis.comum.service.DadosInvalidosException;
import br.pucminas.vitalis.comum.service.Filtros;
import br.pucminas.vitalis.comum.service.RecursoNaoEncontradoException;
import br.pucminas.vitalis.comum.service.NumeroQuartoDuplicadoException;
import br.pucminas.vitalis.quartos.dto.QuartoRequest;
import br.pucminas.vitalis.quartos.model.Quarto;
import br.pucminas.vitalis.quartos.model.SituacaoQuarto;
import br.pucminas.vitalis.quartos.model.TipoQuarto;
import br.pucminas.vitalis.quartos.repository.QuartoRegistro;
import br.pucminas.vitalis.quartos.repository.QuartoRegistroRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;
import java.util.function.Function;
import java.util.function.Predicate;

@Service
public class QuartoService {

    public static final Comparator<Quarto> POR_NUMERO = Comparator.comparing(Quarto::getNumero);
    public static final Comparator<Quarto> POR_MAIS_VAGAS =
            Comparator.comparingInt(Quarto::getVagasDisponiveis).reversed().thenComparing(POR_NUMERO);
    public static final Predicate<Quarto> ATIVO = Quarto::isAtivo;

    private final Map<Long, Quarto> quartos = new ConcurrentHashMap<>();
    private final AtomicLong ids = new AtomicLong();
    private final Armazem<QuartoRegistro> armazem;

    public QuartoService() {
        this(Armazem.<QuartoRegistro>volatil());
    }

    @Autowired
    public QuartoService(QuartoRegistroRepository armazem) {
        this((Armazem<QuartoRegistro>) armazem);
    }

    private QuartoService(Armazem<QuartoRegistro> armazem) {
        this.armazem = armazem;
        for (QuartoRegistro registro : armazem.todos()) {
            ids.accumulateAndGet(registro.getId(), Math::max);
            Quarto quarto = registro.paraModelo();
            quartos.put(quarto.getId(), quarto);
        }
    }

    public synchronized Quarto cadastrar(QuartoRequest request) {
        validarNumeroUnico(request.getNumero(), null);
        request.getTipo().validarCapacidade(request.getCapacidadeMaxima());
        Quarto quarto = new Quarto(ids.incrementAndGet(), request.getNumero().trim(),
                request.getAndar(), request.getCapacidadeMaxima(), request.getTipo());
        quartos.put(quarto.getId(), quarto);
        persistir(quarto);
        return quarto;
    }

    public Quarto buscar(Long id) {
        Quarto quarto = quartos.get(id);
        if (quarto == null) {
            throw new RecursoNaoEncontradoException("Quarto", id);
        }
        return quarto;
    }

    public Quarto buscarEntidade(Long id) {
        return buscar(id);
    }

    public List<Quarto> todos() {
        return new ArrayList<>(quartos.values());
    }

    public <R> List<R> consultar(Predicate<? super Quarto> criterio, Comparator<? super Quarto> ordem,
                                 Function<? super Quarto, ? extends R> projecao) {
        return Filtros.aplicar(quartos.values(), criterio, ordem, projecao);
    }

    public List<Quarto> listar(SituacaoQuarto situacao, Integer andar, TipoQuarto tipo) {
        Predicate<Quarto> porSituacao = situacao == null
                ? ATIVO : Filtros.<Quarto, SituacaoQuarto>igual(Quarto::getSituacao, situacao);
        Predicate<Quarto> criterio = porSituacao
                .and(Filtros.<Quarto, Integer>igual(Quarto::getAndar, andar))
                .and(Filtros.<Quarto, TipoQuarto>igual(Quarto::getTipo, tipo));
        return consultar(criterio, POR_NUMERO, Function.identity());
    }

    public List<Quarto> listarDisponiveis(Integer andar, TipoQuarto tipo) {
        Predicate<Quarto> criterio = ((Predicate<Quarto>) Quarto::estaDisponivel)
                .and(Filtros.<Quarto, Integer>igual(Quarto::getAndar, andar))
                .and(Filtros.<Quarto, TipoQuarto>igual(Quarto::getTipo, tipo));
        return consultar(criterio, POR_MAIS_VAGAS, Function.identity());
    }

    public synchronized Quarto atualizarBloqueio(Long id, SituacaoQuarto situacao) {
        Quarto quarto = buscar(id);
        if (situacao != SituacaoQuarto.MANUTENCAO && situacao != SituacaoQuarto.INTERDITADO
                && situacao != SituacaoQuarto.DISPONIVEL) {
            throw new DadosInvalidosException("A situação administrativa deve ser manutenção, interdição ou disponível",
                    Collections.<String>emptyList());
        }
        synchronized (quarto) {
            try {
                quarto.definirBloqueio(situacao == SituacaoQuarto.DISPONIVEL ? null : situacao);
            } catch (IllegalArgumentException exception) {
                throw new DadosInvalidosException(exception.getMessage(), Collections.<String>emptyList());
            }
        }
        persistir(quarto);
        return quarto;
    }

    public synchronized Quarto atualizar(Long id, QuartoRequest request) {
        Quarto quarto = buscar(id);
        validarNumeroUnico(request.getNumero(), id);
        request.getTipo().validarCapacidade(request.getCapacidadeMaxima());
        synchronized (quarto) {
            quarto.redefinir(request.getNumero().trim(), request.getAndar(),
                    request.getCapacidadeMaxima(), request.getTipo());
        }
        persistir(quarto);
        return quarto;
    }

    public synchronized void desativar(Long id) {
        Quarto quarto = buscar(id);
        synchronized (quarto) {
            quarto.desativar();
        }
        persistir(quarto);
    }

    private void persistir(Quarto quarto) {
        armazem.salvar(QuartoRegistro.de(quarto));
    }

    private void validarNumeroUnico(String numero, Long idIgnorado) {
        String procurado = numero.trim();
        boolean numeroExiste = quartos.values().stream()
                .anyMatch(q -> !q.getId().equals(idIgnorado) && q.getNumero().equalsIgnoreCase(procurado));
        if (numeroExiste) {
            throw new NumeroQuartoDuplicadoException(numero);
        }
    }
}
