package br.pucminas.vitalis.procedimentos.service;

import br.pucminas.vitalis.comum.repository.Armazem;
import br.pucminas.vitalis.comum.service.AgendaService;
import br.pucminas.vitalis.comum.service.Filtros;
import br.pucminas.vitalis.comum.service.HospitalException;
import br.pucminas.vitalis.comum.service.RecursoNaoEncontradoException;
import br.pucminas.vitalis.profissionais.model.Cirurgiao;
import br.pucminas.vitalis.profissionais.model.ProfissionalSaude;
import br.pucminas.vitalis.profissionais.service.ProfissionalService;
import br.pucminas.vitalis.pacientes.service.PacienteAtendimentoService;
import br.pucminas.vitalis.procedimentos.dto.ProcedimentoCirurgicoRequest;
import br.pucminas.vitalis.procedimentos.model.ProcedimentoCirurgico;
import br.pucminas.vitalis.procedimentos.model.StatusProcedimento;
import br.pucminas.vitalis.procedimentos.repository.ProcedimentoRegistro;
import br.pucminas.vitalis.procedimentos.repository.ProcedimentoRegistroRepository;
import br.pucminas.vitalis.procedimentos.repository.ProcedimentoRepositoryMemoria;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.function.Function;
import java.util.function.Predicate;

@Service
public class ProcedimentoCirurgicoService {

    public static final Comparator<ProcedimentoCirurgico> POR_DATA_PREVISTA =
            Comparator.comparing(ProcedimentoCirurgico::getDataHoraPrevista).thenComparing(ProcedimentoCirurgico::getId);

    private static final Logger LOGGER = LoggerFactory.getLogger(ProcedimentoCirurgicoService.class);

    private final ProcedimentoRepositoryMemoria repository;
    private final ProfissionalService profissionalService;
    private final PacienteAtendimentoService pacienteService;
    private final AgendaService agenda;
    private final Armazem<ProcedimentoRegistro> armazem;

    public ProcedimentoCirurgicoService(ProcedimentoRepositoryMemoria repository,
                                        ProfissionalService profissionalService,
                                        PacienteAtendimentoService pacienteService,
                                        AgendaService agenda) {
        this(repository, profissionalService, pacienteService, agenda, Armazem.<ProcedimentoRegistro>volatil());
    }

    @Autowired
    public ProcedimentoCirurgicoService(ProcedimentoRepositoryMemoria repository,
                                        ProfissionalService profissionalService,
                                        PacienteAtendimentoService pacienteService,
                                        AgendaService agenda, ProcedimentoRegistroRepository armazem) {
        this(repository, profissionalService, pacienteService, agenda, (Armazem<ProcedimentoRegistro>) armazem);
    }

    private ProcedimentoCirurgicoService(ProcedimentoRepositoryMemoria repository,
                                         ProfissionalService profissionalService,
                                         PacienteAtendimentoService pacienteService,
                                         AgendaService agenda, Armazem<ProcedimentoRegistro> armazem) {
        this.repository = repository;
        this.profissionalService = profissionalService;
        this.pacienteService = pacienteService;
        this.agenda = agenda;
        this.armazem = armazem;
        armazem.todos().stream()
                .sorted(Comparator.comparing(ProcedimentoRegistro::getId))
                .forEach(this::restaurar);
    }

    public ProcedimentoCirurgico cadastrar(ProcedimentoCirurgicoRequest request) {
        synchronized (agenda) {
            Cirurgiao cirurgiao = profissionalService.buscarCirurgiao(request.getCirurgiaoId());
            int duracao = request.getDuracaoMinutos() == null
                    ? ProcedimentoCirurgico.DURACAO_PADRAO_MINUTOS : request.getDuracaoMinutos();
            ProcedimentoCirurgico procedimento = new ProcedimentoCirurgico(repository.proximoId(),
                    pacienteService.buscarPorId(request.getPacienteId()), cirurgiao,
                    request.getDescricao(), request.getTipoCirurgia(),
                    request.getObservacoesPreOperatorias(), request.getDataHoraPrevista(),
                    request.getSalaCirurgica(), duracao);
            agenda.validarAusenciaDeConflito(procedimento);
            repository.adicionar(procedimento);
            persistir(procedimento);
            return procedimento;
        }
    }

    public ProcedimentoCirurgico buscar(Long id) {
        return repository.buscarPorId(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Procedimento cirúrgico", id));
    }

    public <R> List<R> consultar(Predicate<? super ProcedimentoCirurgico> criterio,
                                 Comparator<? super ProcedimentoCirurgico> ordem,
                                 Function<? super ProcedimentoCirurgico, ? extends R> projecao) {
        return Filtros.aplicar(repository.listar(), criterio, ordem, projecao);
    }

    public List<ProcedimentoCirurgico> listar(Long cirurgiaoId) {
        if (cirurgiaoId != null) {
            profissionalService.buscarCirurgiao(cirurgiaoId);
        }
        return consultar(Filtros.<ProcedimentoCirurgico, Long>igual(p -> p.getCirurgiao().getId(), cirurgiaoId),
                POR_DATA_PREVISTA, Function.identity());
    }

    public ProcedimentoCirurgico iniciar(Long id, LocalDateTime dataHoraEfetiva) {
        synchronized (agenda) {
            ProcedimentoCirurgico procedimento = buscar(id);
            agenda.validarAusenciaDeConflito(
                    procedimento.prepararInicio(dataHoraEfetiva), procedimento);
            procedimento.iniciar(dataHoraEfetiva);
            persistir(procedimento);
            return procedimento;
        }
    }

    public ProcedimentoCirurgico concluir(Long id, LocalDateTime dataHoraEfetiva,
                                          String observacoesPosOperatorias) {
        synchronized (agenda) {
            ProcedimentoCirurgico procedimento = buscar(id);
            procedimento.concluir(dataHoraEfetiva, observacoesPosOperatorias);
            persistir(procedimento);
            return procedimento;
        }
    }

    public ProcedimentoCirurgico cancelar(Long id) {
        synchronized (agenda) {
            ProcedimentoCirurgico procedimento = buscar(id);
            procedimento.cancelar();
            persistir(procedimento);
            return procedimento;
        }
    }

    private void persistir(ProcedimentoCirurgico procedimento) {
        armazem.salvar(ProcedimentoRegistro.de(procedimento));
    }

    private void restaurar(ProcedimentoRegistro registro) {
        repository.reservarIdentificador(registro.getId());
        try {
            ProfissionalSaude responsavel = profissionalService.buscarPorId(registro.getCirurgiaoId());
            if (!(responsavel instanceof Cirurgiao)) {
                throw new IllegalStateException("O responsável registrado não é cirurgião");
            }
            ProcedimentoCirurgico procedimento = new ProcedimentoCirurgico(registro.getId(),
                    pacienteService.buscarPorId(registro.getPacienteId()), (Cirurgiao) responsavel,
                    registro.getDescricao(), registro.getTipoCirurgia(),
                    registro.getObservacoesPreOperatorias(), registro.getDataHoraPrevista(),
                    registro.getSalaCirurgica(), registro.getDuracaoMinutos());
            if (registro.getDataHoraEfetiva() != null) {
                procedimento.iniciar(registro.getDataHoraEfetiva());
            }
            if (registro.getStatus() == StatusProcedimento.CONCLUIDO) {
                procedimento.concluir(registro.getDataHoraConclusao(), registro.getObservacoesPosOperatorias());
            } else if (registro.getStatus() == StatusProcedimento.CANCELADO) {
                procedimento.cancelar();
            }
            repository.adicionar(procedimento);
        } catch (HospitalException | IllegalArgumentException | IllegalStateException exception) {
            LOGGER.warn("Procedimento {} não pôde ser restaurado: {}", registro.getId(), exception.getMessage());
        }
    }
}
