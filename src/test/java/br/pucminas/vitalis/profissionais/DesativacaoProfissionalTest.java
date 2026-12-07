package br.pucminas.vitalis.profissionais;

import br.pucminas.vitalis.Cenario;
import br.pucminas.vitalis.comum.service.ProfissionalIncompativelException;
import br.pucminas.vitalis.comum.service.RecursoNaoEncontradoException;
import br.pucminas.vitalis.consultas.service.CondicaoAtendimentoException;
import br.pucminas.vitalis.profissionais.dto.ProfissionalRequest;
import br.pucminas.vitalis.profissionais.model.ProfissionalSaude;
import br.pucminas.vitalis.profissionais.model.TipoProfissional;
import org.junit.jupiter.api.Test;

import static br.pucminas.vitalis.Cenario.as;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class DesativacaoProfissionalTest {

    private final Cenario cenario = new Cenario();
    private final Long ana = cenario.paciente("Ana");

    @Test
    void desativacaoPreservaOCadastroEOHistorico() {
        Long clinica = cenario.clinico("Dra. Helena");
        cenario.rotina(ana, clinica, as(9, 0));

        cenario.profissionais.desativar(clinica);

        ProfissionalSaude desativada = cenario.profissionais.buscar(clinica);
        assertFalse(desativada.isAtivo());
        assertEquals(7, desativada.getDisponibilidades().size());
        assertEquals(1, cenario.consultas.listar(clinica, null, null, null, null).size());
    }

    @Test
    void profissionalDesativadoNaoRecebeNovosAtendimentos() {
        Long clinica = cenario.clinico("Dra. Helena");
        Long cirurgiao = cenario.cirurgiao("Dr. Paulo", true);

        cenario.profissionais.desativar(clinica);
        cenario.profissionais.desativar(cirurgiao);

        CondicaoAtendimentoException erro = assertThrows(CondicaoAtendimentoException.class,
                () -> cenario.rotina(ana, clinica, as(10, 0)));
        assertEquals("PARTICIPANTE_INATIVO", erro.getCodigo());
        assertThrows(ProfissionalIncompativelException.class,
                () -> cenario.procedimento(ana, cirurgiao, "SC-01", as(14, 0)));
    }

    @Test
    void edicaoSemOCampoAtivoMantemASituacaoAtual() {
        Long clinica = cenario.clinico("Dra. Helena");
        ProfissionalSaude atual = cenario.profissionais.buscar(clinica);
        cenario.profissionais.desativar(clinica);

        ProfissionalSaude editada = cenario.profissionais.atualizar(clinica,
                edicao(atual.getRegistroProfissional(), "Dra. Helena Prado", null));

        assertEquals("Dra. Helena Prado", editada.getNome());
        assertFalse(editada.isAtivo(), "um PUT sem o campo ativo não reativa o profissional");

        assertTrue(cenario.profissionais.atualizar(clinica,
                edicao(atual.getRegistroProfissional(), "Dra. Helena Prado", true)).isAtivo());
        assertTrue(cenario.profissionais.atualizar(clinica,
                edicao(atual.getRegistroProfissional(), "Dra. Helena", null)).isAtivo(),
                "e também não desativa quem está ativo");
        assertFalse(cenario.profissionais.atualizar(clinica,
                edicao(atual.getRegistroProfissional(), "Dra. Helena", false)).isAtivo());
    }

    @Test
    void cadastroSemOCampoAtivoCriaProfissionalAtivo() {
        ProfissionalSaude novo = cenario.profissionais.cadastrar(edicao("CRM-MG 9001", "Dr. Caio", null));

        assertTrue(novo.isAtivo());
    }

    private static ProfissionalRequest edicao(String registro, String nome, Boolean ativo) {
        ProfissionalRequest request = new ProfissionalRequest();
        request.setTipo(TipoProfissional.CLINICO_GERAL);
        request.setNome(nome);
        request.setRegistroProfissional(registro);
        request.setTelefone("31999999999");
        request.setEmail("helena@vitalis.med.br");
        request.setAtivo(ativo);
        return request;
    }

    @Test
    void profissionalInexistenteNaoPodeSerDesativado() {
        assertThrows(RecursoNaoEncontradoException.class, () -> cenario.profissionais.desativar(99L));
    }
}
