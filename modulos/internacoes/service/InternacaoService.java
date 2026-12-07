package br.pucminas.vitalis.internacoes.service;

import br.pucminas.vitalis.comum.model.Atendimento;
import br.pucminas.vitalis.comum.repository.Armazem;
import br.pucminas.vitalis.comum.service.FonteAgenda;
import br.pucminas.vitalis.comum.service.Filtros;
import br.pucminas.vitalis.comum.service.HospitalException;
import br.pucminas.vitalis.comum.service.PacienteJaInternadoException;
import br.pucminas.vitalis.comum.service.RecursoNaoEncontradoException;
import br.pucminas.vitalis.comum.service.TransicaoInvalidaException;
import br.pucminas.vitalis.internacoes.dto.HistoricoInternacaoResponse;
import br.pucminas.vitalis.internacoes.dto.InternacaoRequest;
import br.pucminas.vitalis.internacoes.model.Internacao;
import br.pucminas.vitalis.internacoes.model.StatusInternacao;
import br.pucminas.vitalis.internacoes.repository.InternacaoRegistro;
import br.pucminas.vitalis.internacoes.repository.InternacaoRegistroRepository;
import br.pucminas.vitalis.pacientes.service.PacienteAtendimentoService;
import br.pucminas.vitalis.pacientes.service.PacienteInternacaoService;
import br.pucminas.vitalis.profissionais.service.ProfissionalService;
import br.pucminas.vitalis.quartos.model.Quarto;
import br.pucminas.vitalis.quartos.service.QuartoService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;
import java.util.function.Function;
import java.util.function.Predicate;

@Service
public class InternacaoService implements FonteAgenda, PacienteInternacaoService {

    public static final Comparator<Internacao> MAIS_RECENTES_PRIMEIRO =
            Comparator.comparing(Internacao::getDataEntrada).reversed().thenComparing(Internacao::getId);
    public static final Comparator<Internacao> ORDEM_CRONOLOGICA =
            Comparator.comparing(Internacao::getDataEntrada).thenComparing(Internacao::getId);

    private static final Logger LOGGER = LoggerFactory.getLogger(InternacaoService.class);

    private final Map<Long, Internacao> internacoes = new ConcurrentHashMap<>();
    private final AtomicLong ids = new AtomicLong();
    private final QuartoService quartoService;
    private final PacienteAtendimentoService pacientes;
    private final ProfissionalService profissionais;
    private final Armazem<InternacaoRegistro> armazem;

    public InternacaoService(QuartoService quartoService, PacienteAtendimentoService pacientes,
                             ProfissionalService profissionais) {
        this(quartoService, pacientes, profissionais, Armazem.<InternacaoRegistro>volatil());
    }

    @Autowired
    public InternacaoService(QuartoService quartoService, PacienteAtendimentoService pacientes,
                             ProfissionalService profissionais, InternacaoRegistroRepository armazem) {
        this(quartoService, pacientes, profissionais, (Armazem<InternacaoRegistro>) armazem);
    }

    private InternacaoService(QuartoService quartoService, PacienteAtendimentoService pacientes,
                              ProfissionalService profissionais, Armazem<InternacaoRegistro> armazem) {
        this.quartoService = quartoService;
        this.pacientes = pacientes;
        this.profissionais = profissionais;
        this.armazem = armazem;
        armazem.todos().stream()
                .sorted(Comparator.comparing(InternacaoRegistro::getId))
                .forEach(this::restaurar);
    }

    @Override
    public boolean possuiInternacaoAtiva(Long pacienteId) {
        return internacoes.values().stream()
                .anyMatch(i -> i.getPacienteId().equals(pacienteId) && i.getStatus() == StatusInternacao.ATIVA);
    }

    public synchronized Internacao internar(InternacaoRequest request) {
        if (possuiInternacaoAtiva(request.getPacienteId())) {
            throw new PacienteJaInternadoException(String.valueOf(request.getPacienteId()));
        }
        Quarto quarto = quartoService.buscarEntidade(request.getQuartoId());
        Long novoId = ids.incrementAndGet();
        Internacao internacao = new Internacao(novoId, pacientes.buscarPorId(request.getPacienteId()),
                profissionais.buscarPorId(request.getProfissionalId()), quarto.getId(), request.getDataEntrada(),
                request.getDataPrevistaAlta(), request.getMotivo(), request.getObservacoes());
        synchronized (quarto) {
            quarto.ocupar(novoId);
            internacoes.put(novoId, internacao);
        }
        persistir(internacao);
        return internacao;
    }

    public Internacao buscar(Long id) {
        Internacao internacao = internacoes.get(id);
        if (internacao == null) {
            throw new RecursoNaoEncontradoException("Internação", id);
        }
        return internacao;
    }

    public <R> List<R> consultar(Predicate<? super Internacao> criterio, Comparator<? super Internacao> ordem,
                                 Function<? super Internacao, ? extends R> projecao) {
        return Filtros.aplicar(internacoes.values(), criterio, ordem, projecao);
    }

    public List<Internacao> listar(StatusInternacao status, Long quartoId, Long pacienteId) {
        Predicate<Internacao> criterio = Filtros.<Internacao, StatusInternacao>igual(Internacao::getStatus, status)
                .and(Filtros.<Internacao, Long>igual(Internacao::getQuartoId, quartoId))
                .and(Filtros.<Internacao, Long>igual(Internacao::getPacienteId, pacienteId));
        return consultar(criterio, MAIS_RECENTES_PRIMEIRO, Function.identity());
    }

    public List<HistoricoInternacaoResponse> historico(Long pacienteId) {
        if (pacienteId != null) {
            pacientes.buscarPorId(pacienteId);
        }
        return consultar(Filtros.<Internacao, Long>igual(Internacao::getPacienteId, pacienteId),
                ORDEM_CRONOLOGICA,
                internacao -> new HistoricoInternacaoResponse(internacao,
                        quartoService.buscarEntidade(internacao.getQuartoId())));
    }

    @Override
    public List<Atendimento<?, ?>> listarAtendimentos() {
        return new ArrayList<>(internacoes.values());
    }

    public synchronized Internacao registrarAlta(Long id, LocalDateTime dataEfetivaAlta) {
        Internacao internacao = buscar(id);
        if (internacao.getStatus() != StatusInternacao.ATIVA) {
            throw new TransicaoInvalidaException("Somente uma internação ativa pode receber alta");
        }
        Quarto quarto = quartoService.buscarEntidade(internacao.getQuartoId());
        synchronized (quarto) {
            if (!quarto.getInternacoesAtivas().contains(id)) {
                throw new IllegalStateException("A ocupação do quarto não corresponde à internação ativa");
            }
            internacao.registrarAlta(dataEfetivaAlta);
            quarto.liberar(id);
        }
        persistir(internacao);
        return internacao;
    }

    public synchronized Internacao cancelar(Long id) {
        Internacao internacao = buscar(id);
        if (internacao.getStatus() != StatusInternacao.ATIVA) {
            throw new TransicaoInvalidaException("Somente uma internação ativa pode ser cancelada");
        }
        Quarto quarto = quartoService.buscarEntidade(internacao.getQuartoId());
        synchronized (quarto) {
            if (!quarto.getInternacoesAtivas().contains(id)) {
                throw new IllegalStateException("A ocupação do quarto não corresponde à internação ativa");
            }
            internacao.cancelar(LocalDateTime.now());
            quarto.liberar(id);
        }
        persistir(internacao);
        return internacao;
    }

    public synchronized Internacao transferir(Long id, Long novoQuartoId) {
        Internacao internacao = buscar(id);
        if (internacao.getStatus() != StatusInternacao.ATIVA) {
            throw new TransicaoInvalidaException("Somente uma internação ativa pode ser transferida");
        }
        if (internacao.getQuartoId().equals(novoQuartoId)) {
            throw new TransicaoInvalidaException("O paciente já está neste quarto");
        }
        Quarto novoQuarto = quartoService.buscarEntidade(novoQuartoId);
        Quarto quartoAtual = quartoService.buscarEntidade(internacao.getQuartoId());
        LocalDateTime dataTransferencia = LocalDateTime.now();
        Long novaInternacaoId = ids.incrementAndGet();
        Internacao novaInternacao = new Internacao(novaInternacaoId, internacao.getPaciente(),
                internacao.getProfissional(), novoQuartoId, dataTransferencia,
                internacao.getDataPrevistaAlta(), internacao.getMotivo(), internacao.getObservacoes());
        synchronized (novoQuarto) {
            synchronized (quartoAtual) {
                if (!quartoAtual.getInternacoesAtivas().contains(id)) {
                    throw new IllegalStateException("A ocupação do quarto não corresponde à internação ativa");
                }
                novoQuarto.ocupar(novaInternacaoId);
                internacao.registrarTransferencia(dataTransferencia);
                quartoAtual.liberar(id);
                internacoes.put(novaInternacaoId, novaInternacao);
            }
        }
        persistir(internacao);
        persistir(novaInternacao);
        return novaInternacao;
    }

    private void persistir(Internacao internacao) {
        armazem.salvar(InternacaoRegistro.de(internacao));
    }

    private void restaurar(InternacaoRegistro registro) {
        ids.accumulateAndGet(registro.getId(), Math::max);
        try {
            Internacao internacao = new Internacao(registro.getId(), pacientes.buscarPorId(registro.getPacienteId()),
                    profissionais.buscarPorId(registro.getProfissionalId()), registro.getQuartoId(),
                    registro.getDataEntrada(), registro.getDataPrevistaAlta(), registro.getMotivo(),
                    registro.getObservacoes());
            if (registro.getStatus() == StatusInternacao.ALTA_CONCEDIDA) {
                internacao.registrarAlta(registro.getDataEfetivaAlta());
            } else if (registro.getStatus() == StatusInternacao.TRANSFERIDA) {
                internacao.registrarTransferencia(registro.getDataEfetivaAlta());
            } else if (registro.getStatus() == StatusInternacao.CANCELADA) {
                internacao.cancelar(registro.getDataEfetivaAlta());
            } else {
                quartoService.buscarEntidade(registro.getQuartoId()).ocupar(registro.getId());
            }
            internacoes.put(internacao.getId(), internacao);
        } catch (HospitalException | IllegalArgumentException exception) {
            LOGGER.warn("Internação {} não pôde ser restaurada: {}", registro.getId(), exception.getMessage());
        }
    }
}
