package br.pucminas.vitalis.config;

import br.pucminas.vitalis.comum.model.UF;
import br.pucminas.vitalis.consultas.dto.CriarConsultaRequest;
import br.pucminas.vitalis.consultas.model.ModalidadeConsulta;
import br.pucminas.vitalis.consultas.service.ConsultaService;
import br.pucminas.vitalis.internacoes.dto.InternacaoRequest;
import br.pucminas.vitalis.internacoes.service.InternacaoService;
import br.pucminas.vitalis.pacientes.dto.EnderecoDTO;
import br.pucminas.vitalis.pacientes.dto.PacienteRequest;
import br.pucminas.vitalis.pacientes.service.PacienteService;
import br.pucminas.vitalis.procedimentos.dto.ProcedimentoCirurgicoRequest;
import br.pucminas.vitalis.procedimentos.service.ProcedimentoCirurgicoService;
import br.pucminas.vitalis.profissionais.dto.DisponibilidadeRequest;
import br.pucminas.vitalis.profissionais.dto.ProfissionalRequest;
import br.pucminas.vitalis.profissionais.model.DiaSemana;
import br.pucminas.vitalis.profissionais.model.Especialidade;
import br.pucminas.vitalis.profissionais.model.TipoProfissional;
import br.pucminas.vitalis.profissionais.service.ProfissionalCadastroService;
import br.pucminas.vitalis.quartos.dto.QuartoRequest;
import br.pucminas.vitalis.quartos.model.SituacaoQuarto;
import br.pucminas.vitalis.quartos.model.TipoQuarto;
import br.pucminas.vitalis.quartos.service.QuartoService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Component
@Profile("!demo")
@ConditionalOnProperty(name = "vitalis.dados-iniciais.habilitado", havingValue = "true")
public class DadosIniciais implements ApplicationRunner {

    private static final Logger LOGGER = LoggerFactory.getLogger(DadosIniciais.class);

    private final PacienteService pacientes;
    private final ProfissionalCadastroService profissionais;
    private final QuartoService quartos;
    private final ConsultaService consultas;
    private final InternacaoService internacoes;
    private final ProcedimentoCirurgicoService procedimentos;

    public DadosIniciais(PacienteService pacientes, ProfissionalCadastroService profissionais,
                         QuartoService quartos, ConsultaService consultas, InternacaoService internacoes,
                         ProcedimentoCirurgicoService procedimentos) {
        this.pacientes = pacientes;
        this.profissionais = profissionais;
        this.quartos = quartos;
        this.consultas = consultas;
        this.internacoes = internacoes;
        this.procedimentos = procedimentos;
    }

    @Override
    public void run(ApplicationArguments args) {
        boolean bancoVazio = pacientes.listar(null, null, 0, 1).getTotalDeItens() == 0
                && profissionais.todos().isEmpty() && quartos.todos().isEmpty();
        if (!bancoVazio) {
            return;
        }
        Long ana = paciente("Ana Beatriz Souza", "52998224725", LocalDate.of(1988, 4, 12));
        Long bruno = paciente("Bruno Henrique Costa", "11144477735", LocalDate.of(1975, 9, 3));
        Long clara = paciente("Clara Martins Rocha", "39053344705", LocalDate.of(2015, 1, 22));
        Long davi = paciente("Davi Oliveira Santos", "15350946056", LocalDate.of(1960, 6, 30));

        Long clinica = profissional(TipoProfissional.CLINICO_GERAL, "Dra. Helena Prado", "CRM-MG 10001", null, null);
        Long cardiologista = profissional(TipoProfissional.ESPECIALISTA, "Dr. Rafael Lima", "CRM-MG 10002",
                Especialidade.CARDIOLOGIA, null);
        profissional(TipoProfissional.ESPECIALISTA, "Dra. Carla Mendes", "CRM-MG 10003", Especialidade.PEDIATRIA, null);
        Long cirurgiao = profissional(TipoProfissional.CIRURGIAO, "Dr. Paulo Viana", "CRM-MG 10004", null,
                "Cirurgia geral");

        quarto("101", 1, 3, TipoQuarto.ENFERMARIA);
        quarto("102", 1, 2, TipoQuarto.ENFERMARIA);
        Long apartamento = quarto("201", 2, 1, TipoQuarto.APARTAMENTO);
        quarto("301", 3, 1, TipoQuarto.UTI);
        Long isolamento = quarto("302", 3, 1, TipoQuarto.ISOLAMENTO);
        quartos.atualizarBloqueio(isolamento, SituacaoQuarto.MANUTENCAO);

        LocalDate amanha = LocalDate.now().plusDays(1);
        consulta(ModalidadeConsulta.ROTINA, ana, clinica, amanha, LocalTime.of(9, 0), null);
        consulta(ModalidadeConsulta.ESPECIALIZADA, bruno, cardiologista, amanha, LocalTime.of(10, 0),
                Especialidade.CARDIOLOGIA);

        InternacaoRequest internacao = new InternacaoRequest();
        internacao.setPacienteId(davi);
        internacao.setProfissionalId(clinica);
        internacao.setQuartoId(apartamento);
        internacao.setDataEntrada(LocalDateTime.now().withSecond(0).withNano(0));
        internacao.setDataPrevistaAlta(LocalDate.now().plusDays(3));
        internacao.setMotivo("Pneumonia em observação");
        internacoes.internar(internacao);

        ProcedimentoCirurgicoRequest procedimento = new ProcedimentoCirurgicoRequest();
        procedimento.setPacienteId(clara);
        procedimento.setCirurgiaoId(cirurgiao);
        procedimento.setDescricao("Apendicectomia videolaparoscópica");
        procedimento.setTipoCirurgia("Eletiva");
        procedimento.setSalaCirurgica("SC-01");
        procedimento.setDuracaoMinutos(90);
        procedimento.setDataHoraPrevista(LocalDateTime.of(amanha, LocalTime.of(14, 0)));
        procedimentos.cadastrar(procedimento);

        LOGGER.info("Dados iniciais de demonstração gravados no banco");
    }

    private Long paciente(String nome, String cpf, LocalDate nascimento) {
        EnderecoDTO endereco = new EnderecoDTO();
        endereco.setLogradouro("Avenida Dom José Gaspar");
        endereco.setNumero("500");
        endereco.setBairro("Coração Eucarístico");
        endereco.setCidade("Belo Horizonte");
        endereco.setUf(UF.MG);
        endereco.setCep("30535901");
        PacienteRequest request = new PacienteRequest();
        request.setNome(nome);
        request.setCpf(cpf);
        request.setDataNascimento(nascimento);
        request.setTelefone("31999990000");
        request.setEmail(cpf + "@pacientes.vitalis.med.br");
        request.setEndereco(endereco);
        return pacientes.criar(request).getId();
    }

    private Long profissional(TipoProfissional tipo, String nome, String registro,
                              Especialidade especialidade, String areaCirurgica) {
        ProfissionalRequest request = new ProfissionalRequest();
        request.setTipo(tipo);
        request.setNome(nome);
        request.setRegistroProfissional(registro);
        request.setTelefone("3133190000");
        request.setEmail(registro.replaceAll("\\W", "").toLowerCase() + "@vitalis.med.br");
        request.setEspecialidade(especialidade);
        request.setAreaCirurgica(areaCirurgica);
        Long id = profissionais.cadastrar(request).getId();
        for (DiaSemana dia : DiaSemana.values()) {
            DisponibilidadeRequest janela = new DisponibilidadeRequest();
            janela.setDiaSemana(dia);
            janela.setHoraInicio(LocalTime.of(7, 0));
            janela.setHoraFim(LocalTime.of(19, 0));
            profissionais.adicionarDisponibilidade(id, janela);
        }
        return id;
    }

    private Long quarto(String numero, int andar, int capacidade, TipoQuarto tipo) {
        QuartoRequest request = new QuartoRequest();
        request.setNumero(numero);
        request.setAndar(andar);
        request.setCapacidadeMaxima(capacidade);
        request.setTipo(tipo);
        return quartos.cadastrar(request).getId();
    }

    private void consulta(ModalidadeConsulta modalidade, Long pacienteId, Long profissionalId,
                          LocalDate data, LocalTime horario, Especialidade especialidade) {
        CriarConsultaRequest request = new CriarConsultaRequest();
        request.modalidade = modalidade;
        request.pacienteId = pacienteId;
        request.profissionalId = profissionalId;
        request.data = data;
        request.horario = horario;
        request.duracaoMinutos = 30;
        request.especialidade = especialidade;
        request.motivo = modalidade == ModalidadeConsulta.ROTINA ? "Avaliação de rotina" : "Acompanhamento cardiológico";
        consultas.criar(request);
    }
}
