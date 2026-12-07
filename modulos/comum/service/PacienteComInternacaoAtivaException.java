package br.pucminas.vitalis.comum.service;

public class PacienteComInternacaoAtivaException extends RegraDeNegocioException {

    private final String nomePaciente;

    public PacienteComInternacaoAtivaException(String nomePaciente) {
        super("PACIENTE_COM_INTERNACAO_ATIVA",
                "O paciente " + nomePaciente + " possui internação ativa e não pode ser desativado");
        this.nomePaciente = nomePaciente;
    }

    public String getNomePaciente() {
        return nomePaciente;
    }
}
