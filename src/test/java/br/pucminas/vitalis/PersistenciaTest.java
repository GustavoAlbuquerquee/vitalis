package br.pucminas.vitalis;

import br.pucminas.vitalis.comum.model.UF;
import br.pucminas.vitalis.comum.service.AgendaService;
import br.pucminas.vitalis.comum.service.TipoQuartoIncompativelException;
import br.pucminas.vitalis.consultas.dto.ConsultaResponse;
import br.pucminas.vitalis.consultas.dto.CriarConsultaRequest;
import br.pucminas.vitalis.consultas.model.ModalidadeConsulta;
import br.pucminas.vitalis.consultas.model.SituacaoConsulta;
import br.pucminas.vitalis.consultas.repository.ConsultaRegistroRepository;
import br.pucminas.vitalis.consultas.repository.ConsultaRepositoryMemoria;
import br.pucminas.vitalis.consultas.service.ConsultaService;
import br.pucminas.vitalis.internacoes.dto.InternacaoRequest;
import br.pucminas.vitalis.internacoes.model.Internacao;
import br.pucminas.vitalis.internacoes.model.StatusInternacao;
import br.pucminas.vitalis.internacoes.repository.InternacaoRegistroRepository;
import br.pucminas.vitalis.internacoes.service.InternacaoService;
import br.pucminas.vitalis.pacientes.dto.EnderecoDTO;
import br.pucminas.vitalis.pacientes.dto.PacienteRequest;
import br.pucminas.vitalis.pacientes.repository.PacienteRegistroRepository;
import br.pucminas.vitalis.pacientes.repository.PacienteRepositoryPersistente;
import br.pucminas.vitalis.pacientes.service.PacienteService;
import br.pucminas.vitalis.procedimentos.dto.ProcedimentoCirurgicoRequest;
import br.pucminas.vitalis.procedimentos.model.ProcedimentoCirurgico;
import br.pucminas.vitalis.procedimentos.model.StatusProcedimento;
import br.pucminas.vitalis.procedimentos.repository.ProcedimentoRegistroRepository;
import br.pucminas.vitalis.procedimentos.repository.ProcedimentoRepositoryMemoria;
import br.pucminas.vitalis.procedimentos.service.ProcedimentoCirurgicoService;
import br.pucminas.vitalis.profissionais.dto.DisponibilidadeRequest;
import br.pucminas.vitalis.profissionais.dto.ProfissionalRequest;
import br.pucminas.vitalis.profissionais.model.DiaSemana;
import br.pucminas.vitalis.profissionais.model.Especialidade;
import br.pucminas.vitalis.profissionais.model.Especialista;
import br.pucminas.vitalis.profissionais.model.TipoProfissional;
import br.pucminas.vitalis.profissionais.repository.ProfissionalRegistroRepository;
import br.pucminas.vitalis.profissionais.service.ProfissionalCadastroService;
import br.pucminas.vitalis.quartos.dto.QuartoRequest;
import br.pucminas.vitalis.quartos.model.Quarto;
import br.pucminas.vitalis.quartos.model.SituacaoQuarto;
import br.pucminas.vitalis.quartos.model.TipoQuarto;
import br.pucminas.vitalis.quartos.repository.QuartoRegistro;
import br.pucminas.vitalis.quartos.repository.QuartoRegistroRepository;
import br.pucminas.vitalis.quartos.service.QuartoService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Arrays;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
class PersistenciaTest {

    @Autowired private PacienteService pacientes;
    @Autowired private ProfissionalCadastroService profissionais;
    @Autowired private QuartoService quartos;
    @Autowired private InternacaoService internacoes;
    @Autowired private ConsultaService consultas;
    @Autowired private ProcedimentoCirurgicoService procedimentos;
    @Autowired private Clock relogio;

    @Autowired private PacienteRegistroRepository pacientesNoBanco;
    @Autowired private ProfissionalRegistroRepository profissionaisNoBanco;
    @Autowired private QuartoRegistroRepository quartosNoBanco;
    @Autowired private InternacaoRegistroRepository internacoesNoBanco;
    @Autowired private ConsultaRegistroRepository consultasNoBanco;
    @Autowired private ProcedimentoRegistroRepository procedimentosNoBanco;

    @Test
    void estadoGravadoNoBancoEhReconstruidoPorNovasInstanciasDosServicos() {
        Long pacienteId = paciente("Paciente Persistido", "29537914060");
        Long outroPacienteId = paciente("Outro Persistido", "76552134008");
        Long especialistaId = especialista("PERSIST-1");
        Long cirurgiaoId = cirurgiao("PERSIST-2");
        Quarto quarto = quarto("PERSIST-Q", 2);
        Internacao internacao = internar(pacienteId, especialistaId, quarto.getId());
        LocalDate data = LocalDate.now(relogio).plusYears(2);
        ConsultaResponse consulta = consultaConcluida(outroPacienteId, especialistaId, data);
        ProcedimentoCirurgico procedimento = procedimentoIniciado(outroPacienteId, cirurgiaoId, data);

        PacienteService pacientesReabertos = new PacienteService(new PacienteRepositoryPersistente(pacientesNoBanco));
        ProfissionalCadastroService profissionaisReabertos = new ProfissionalCadastroService(profissionaisNoBanco,
                pacientesReabertos::buscarEntidadePorId);
        QuartoService quartosReabertos = new QuartoService(quartosNoBanco);
        InternacaoService internacoesReabertas = new InternacaoService(quartosReabertos,
                pacientesReabertos::buscarEntidadePorId, profissionaisReabertos, internacoesNoBanco);
        ConsultaRepositoryMemoria consultasEmMemoria = new ConsultaRepositoryMemoria();
        ProcedimentoRepositoryMemoria procedimentosEmMemoria = new ProcedimentoRepositoryMemoria();
        AgendaService agenda = new AgendaService(Arrays.asList(consultasEmMemoria, procedimentosEmMemoria));
        ConsultaService consultasReabertas = new ConsultaService(consultasEmMemoria,
                pacientesReabertos::buscarEntidadePorId, profissionaisReabertos, agenda, relogio, consultasNoBanco);
        ProcedimentoCirurgicoService procedimentosReabertos = new ProcedimentoCirurgicoService(procedimentosEmMemoria,
                profissionaisReabertos, pacientesReabertos::buscarEntidadePorId, agenda, procedimentosNoBanco);

        assertEquals("Paciente Persistido", pacientesReabertos.buscarPorId(pacienteId).getNome());
        Especialista especialista = (Especialista) profissionaisReabertos.buscar(especialistaId);
        assertEquals(Especialidade.CARDIOLOGIA, especialista.getEspecialidade());
        assertEquals(7, especialista.getDisponibilidades().size());

        Quarto quartoReaberto = quartosReabertos.buscar(quarto.getId());
        assertEquals(1, quartoReaberto.getOcupacaoAtual());
        assertEquals(1, quartoReaberto.getVagasDisponiveis());
        assertEquals(StatusInternacao.ATIVA, internacoesReabertas.buscar(internacao.getId()).getStatus());

        ConsultaResponse consultaReaberta = consultasReabertas.buscar(consulta.id);
        assertEquals(SituacaoConsulta.CONCLUIDA, consultaReaberta.status);
        assertEquals("Paciente avaliado", consultaReaberta.observacoes);

        ProcedimentoCirurgico procedimentoReaberto = procedimentosReabertos.buscar(procedimento.getId());
        assertEquals(StatusProcedimento.EM_ANDAMENTO, procedimentoReaberto.getStatus());
        assertEquals("SC-PERSIST", procedimentoReaberto.getSalaCirurgica());

        internacoesReabertas.registrarAlta(internacao.getId(), internacao.getDataEntrada().plusDays(1));
        QuartoService quartosAposAlta = new QuartoService(quartosNoBanco);
        InternacaoService internacoesAposAlta = new InternacaoService(quartosAposAlta,
                pacientesReabertos::buscarEntidadePorId, profissionaisReabertos, internacoesNoBanco);
        assertEquals(StatusInternacao.ALTA_CONCEDIDA, internacoesAposAlta.buscar(internacao.getId()).getStatus());
        assertEquals(SituacaoQuarto.DISPONIVEL, quartosAposAlta.buscar(quarto.getId()).getSituacao());
        assertEquals(0, quartosAposAlta.buscar(quarto.getId()).getOcupacaoAtual());

        Quarto novo = quartosAposAlta.cadastrar(requisicaoQuarto("PERSIST-NOVO", 2));
        assertTrue(novo.getId() > quarto.getId());
    }

    @Test
    void quartoAntigoForaDaRegraDoTipoContinuaSendoRestaurado() {
        Quarto legado = new Quarto(9001L, "LEGADO-UTI", 4, 3, TipoQuarto.UTI);
        quartosNoBanco.save(QuartoRegistro.de(legado));

        QuartoService quartosReabertos = new QuartoService(quartosNoBanco);

        Quarto restaurado = quartosReabertos.buscar(9001L);
        assertEquals(TipoQuarto.UTI, restaurado.getTipo());
        assertEquals(3, restaurado.getCapacidadeMaxima());
        assertEquals(3, restaurado.getVagasDisponiveis());
        assertThrows(TipoQuartoIncompativelException.class,
                () -> quartosReabertos.cadastrar(requisicaoQuarto("NOVA-UTI", 3, TipoQuarto.UTI)));
        assertThrows(TipoQuartoIncompativelException.class,
                () -> quartosReabertos.atualizar(9001L, requisicaoQuarto("LEGADO-UTI", 3, TipoQuarto.UTI)));
        quartosReabertos.atualizar(9001L, requisicaoQuarto("LEGADO-UTI", 1, TipoQuarto.UTI));
        assertEquals(1, new QuartoService(quartosNoBanco).buscar(9001L).getCapacidadeMaxima());
    }

    @Test
    void internacaoCanceladaNaoVoltaAOcuparOQuartoAposReiniciar() {
        Long pacienteId = paciente("Paciente Cancelado", "96001338914");
        Long especialistaId = especialista("PERSIST-3");
        Quarto quarto = quarto("PERSIST-CANCELADA", 2);
        Internacao internacao = internar(pacienteId, especialistaId, quarto.getId());
        internacoes.cancelar(internacao.getId());

        QuartoService quartosReabertos = new QuartoService(quartosNoBanco);
        InternacaoService internacoesReabertas = new InternacaoService(quartosReabertos,
                pacientes::buscarEntidadePorId, profissionais, internacoesNoBanco);

        Internacao reaberta = internacoesReabertas.buscar(internacao.getId());
        assertEquals(StatusInternacao.CANCELADA, reaberta.getStatus());
        assertEquals(internacao.getDataEfetivaAlta(), reaberta.getDataEfetivaAlta());
        assertEquals(0, quartosReabertos.buscar(quarto.getId()).getOcupacaoAtual());
    }

    @Test
    void quartoDesativadoContinuaDesativadoAposReiniciar() {
        Quarto quarto = quarto("PERSIST-DESATIVADO", 2);
        quartos.desativar(quarto.getId());

        Quarto reaberto = new QuartoService(quartosNoBanco).buscar(quarto.getId());

        assertEquals(SituacaoQuarto.DESATIVADO, reaberto.getSituacao());
        assertEquals(0, reaberto.getVagasDisponiveis());
    }

    private Long paciente(String nome, String cpf) {
        EnderecoDTO endereco = new EnderecoDTO();
        endereco.setLogradouro("Rua B");
        endereco.setNumero("10");
        endereco.setBairro("Centro");
        endereco.setCidade("Belo Horizonte");
        endereco.setUf(UF.MG);
        endereco.setCep("30140000");
        PacienteRequest request = new PacienteRequest();
        request.setNome(nome);
        request.setCpf(cpf);
        request.setDataNascimento(LocalDate.of(1980, 5, 5));
        request.setTelefone("31999999999");
        request.setEmail(cpf + "@teste.com");
        request.setEndereco(endereco);
        return pacientes.criar(request).getId();
    }

    private Long especialista(String registro) {
        ProfissionalRequest request = profissional(TipoProfissional.ESPECIALISTA, registro);
        request.setEspecialidade(Especialidade.CARDIOLOGIA);
        return comAgenda(profissionais.cadastrar(request).getId());
    }

    private Long cirurgiao(String registro) {
        ProfissionalRequest request = profissional(TipoProfissional.CIRURGIAO, registro);
        request.setAreaCirurgica("Cirurgia geral");
        return comAgenda(profissionais.cadastrar(request).getId());
    }

    private ProfissionalRequest profissional(TipoProfissional tipo, String registro) {
        ProfissionalRequest request = new ProfissionalRequest();
        request.setTipo(tipo);
        request.setNome("Profissional " + registro);
        request.setRegistroProfissional(registro);
        request.setTelefone("31999999999");
        request.setEmail(registro.toLowerCase() + "@teste.com");
        return request;
    }

    private Long comAgenda(Long id) {
        for (DiaSemana dia : DiaSemana.values()) {
            DisponibilidadeRequest janela = new DisponibilidadeRequest();
            janela.setDiaSemana(dia);
            janela.setHoraInicio(LocalTime.of(8, 0));
            janela.setHoraFim(LocalTime.of(18, 0));
            profissionais.adicionarDisponibilidade(id, janela);
        }
        return id;
    }

    private Quarto quarto(String numero, int capacidade) {
        return quartos.cadastrar(requisicaoQuarto(numero, capacidade));
    }

    private QuartoRequest requisicaoQuarto(String numero, int capacidade) {
        return requisicaoQuarto(numero, capacidade, TipoQuarto.ENFERMARIA);
    }

    private QuartoRequest requisicaoQuarto(String numero, int capacidade, TipoQuarto tipo) {
        QuartoRequest request = new QuartoRequest();
        request.setNumero(numero);
        request.setAndar(5);
        request.setCapacidadeMaxima(capacidade);
        request.setTipo(tipo);
        return request;
    }

    private Internacao internar(Long pacienteId, Long profissionalId, Long quartoId) {
        InternacaoRequest request = new InternacaoRequest();
        request.setPacienteId(pacienteId);
        request.setProfissionalId(profissionalId);
        request.setQuartoId(quartoId);
        request.setDataEntrada(LocalDateTime.of(2030, 3, 1, 8, 0));
        request.setDataPrevistaAlta(LocalDate.of(2030, 3, 4));
        request.setMotivo("Observação");
        return internacoes.internar(request);
    }

    private ConsultaResponse consultaConcluida(Long pacienteId, Long profissionalId, LocalDate data) {
        CriarConsultaRequest request = new CriarConsultaRequest();
        request.modalidade = ModalidadeConsulta.ESPECIALIZADA;
        request.especialidade = Especialidade.CARDIOLOGIA;
        request.pacienteId = pacienteId;
        request.profissionalId = profissionalId;
        request.data = data;
        request.horario = LocalTime.of(9, 0);
        request.duracaoMinutos = 30;
        request.motivo = "Retorno";
        ConsultaResponse criada = consultas.criar(request);
        consultas.confirmar(criada.id);
        consultas.iniciar(criada.id);
        return consultas.concluir(criada.id, "Paciente avaliado");
    }

    private ProcedimentoCirurgico procedimentoIniciado(Long pacienteId, Long cirurgiaoId, LocalDate data) {
        ProcedimentoCirurgicoRequest request = new ProcedimentoCirurgicoRequest();
        request.setPacienteId(pacienteId);
        request.setCirurgiaoId(cirurgiaoId);
        request.setDescricao("Colecistectomia");
        request.setTipoCirurgia("Eletiva");
        request.setSalaCirurgica("SC-PERSIST");
        request.setDuracaoMinutos(90);
        request.setDataHoraPrevista(LocalDateTime.of(data, LocalTime.of(13, 0)));
        ProcedimentoCirurgico criado = procedimentos.cadastrar(request);
        return procedimentos.iniciar(criado.getId(), LocalDateTime.of(data, LocalTime.of(13, 5)));
    }
}
