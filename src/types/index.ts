// ==========================================
// ENUMS
// ==========================================

export type CargoFuncionarioEnum =
  | 'RECEPCIONISTA'
  | 'SECRETARIA'
  | 'AUXILIAR_SAUDE_BUCAL'
  | 'AUXILIAR_DENTARIO'
  | 'TECNICO_SAUDE_BUCAL'
  | 'TECNICO_PROTESE_DENTARIA'
  | 'TECNICO_RADIOLOGIA'
  | 'AUXILIAR_ADMINISTRATIVO'
  | 'ADMINISTRATIVO'
  | 'SOCIO'
  | 'COORDENADOR_CLINICO'
  | 'GERENTE'
  | 'FINANCEIRO'
  | 'MARKETING'
  | 'COMERCIAL'
  | 'SERVICOS_GERAIS'
  | 'SEGURANCA'
  | 'ESTAGIARIO'
  | 'OUTRO';

export type CategoriaContaPagarEnum =
  | 'ALUGUEL'
  | 'MATERIAL_ODONTOLOGICO'
  | 'EQUIPAMENTO'
  | 'SALARIO'
  | 'AGUA'
  | 'LUZ'
  | 'INTERNET'
  | 'MANUTENCAO'
  | 'IMPOSTO'
  | 'OUTRO';

export type CategoriaEstoqueEnum =
  | 'DESCARTAVEL'
  | 'MEDICAMENTO'
  | 'INSTRUMENTO'
  | 'ANESTESICO'
  | 'MATERIAL_RESTAURADOR'
  | 'MATERIAL_PROTESE'
  | 'EPI'
  | 'LIMPEZA'
  | 'OUTRO';

export type CondicaoDenteEnum =
  | 'HIGIDO'
  | 'CARIE'
  | 'RESTAURACAO_SATISFATORIA'
  | 'RESTAURACAO_INSATISFATORIA'
  | 'AUSENTE'
  | 'ENDODONTIA'
  | 'PROTESE_FIXA'
  | 'PROTESE_REMOVIVEL'
  | 'IMPLANTE'
  | 'FRATURA'
  | 'DENTE_INCLUSO'
  | 'EXTRACAO_INDICADA'
  | 'SELANTE'
  // legadas — odontogramas antigos são imutáveis, esses valores existem pra sempre
  | 'SAUDAVEL'
  | 'CARIADO'
  | 'RESTAURADO'
  | 'COROA'
  | 'FRATURADO'
  | 'EM_TRATAMENTO'
  | 'EXTRAIR';

export type EspecialidadeEnum =
  | 'CLINICO_GERAL'
  | 'ORTODONTIA'
  | 'IMPLANTODONTIA'
  | 'ENDODONTIA'
  | 'PERIODONTIA'
  | 'ODONTOPEDIATRIA'
  | 'CIRURGIA'
  | 'PROTESE'
  | 'ESTETICA'
  | 'RADIOLOGIA';

export type FormaPagamentoEnum =
  | 'DINHEIRO'
  | 'PIX'
  | 'CARTAO_CREDITO'
  | 'CARTAO_DEBITO'
  | 'CONVENIO'
  | 'BOLETO'
  | 'TRANSFERENCIA';

export type NomeProcedimentoEnum =
  | 'RESTAURACAO_RESINA'
  | 'RESTAURACAO_AMALGAMA'
  | 'INLAY'
  | 'ONLAY'
  | 'FACETA_PORCELANA'
  | 'FACETA_RESINA'
  | 'TRATAMENTO_CANAL_UNIRRADICULAR'
  | 'TRATAMENTO_CANAL_BIRRADICULAR'
  | 'TRATAMENTO_CANAL_MULTIRRADICULAR'
  | 'RETRATAMENTO_CANAL'
  | 'PROFILAXIA'
  | 'RASPAGEM_SUPRAGENGIVAL'
  | 'RASPAGEM_SUBGENGIVAL'
  | 'GENGIVECTOMIA'
  | 'ENXERTO_GENGIVAL'
  | 'EXTRACAO_SIMPLES'
  | 'EXTRACAO_DENTE_SISO'
  | 'CIRURGIA_PERIODONTAL'
  | 'FRENECTOMIA'
  | 'BIOPSIA'
  | 'INSTALACAO_IMPLANTE'
  | 'INSTALACAO_PROTESE_SOBRE_IMPLANTE'
  | 'ENXERTO_OSSEO'
  | 'PROTESE_PARCIAL_REMOVIVEL'
  | 'PROTESE_TOTAL'
  | 'COROA_PORCELANA'
  | 'COROA_METALICA'
  | 'PONTE_FIXA'
  | 'APARELHO_METALICO'
  | 'APARELHO_ESTETICO'
  | 'APARELHO_INVISIVEL'
  | 'MANUTENCAO_ORTODONTICA'
  | 'CONTENCAO'
  | 'SELANTE'
  | 'FLUORTERAPIA'
  | 'COROA_PEDIATRICA'
  | 'PULPOTOMIA'
  | 'CLAREAMENTO_CASEIRO'
  | 'CLAREAMENTO_CONSULTORIO'
  | 'MICROABRASAO'
  | 'RADIOGRAFIA_PERIAPICAL'
  | 'RADIOGRAFIA_PANORAMICA'
  | 'TOMOGRAFIA';

export type RegiaoEnum =
  | 'SUPERIOR'
  | 'INFERIOR'
  | 'ANTERIOR'
  | 'POSTERIOR';

export type SexoEnum =
  | 'MASCULINO'
  | 'FEMININO'
  | 'OUTRO';

export type StatusAgendamentoEnum =
  | 'AGENDADO'
  | 'CONFIRMADO'
  | 'EM_ATENDIMENTO'
  | 'REALIZADO'
  | 'FALTOU'
  | 'CANCELADO';

export type TipoAgendamentoEnum =
  | 'AVALIACAO'
  | 'CONSULTA'
  | 'RETORNO'
  | 'PROCEDIMENTO'
  | 'MANUTENCAO'
  | 'URGENCIA'
  | 'DOCUMENTACAO';

export type StatusFinanceiroEnum =
  | 'PENDENTE'
  | 'PAGO'
  | 'ATRASADO'
  | 'CANCELADO';

export type StatusProcedimentoEnum =
  | 'ORCADO'
  | 'AGENDADO'
  | 'EM_ANDAMENTO'
  | 'CONCLUIDO'
  | 'CANCELADO';

export type TipoDocumentoEnum =
  | 'RADIOGRAFIA'
  | 'FOTO_INTRAORAL'
  | 'FOTO_EXTRAORAL'
  | 'LAUDO'
  | 'CONTRATO'
  | 'ORCAMENTO_ASSINADO'
  | 'TERMO_CONSENTIMENTO'
  | 'OUTRO';

export type EstadoCivil =
  | 'SOLTEIRO'
  | 'CASADO'
  | 'DIVORCIADO'
  | 'VIUVO'
  | 'OUTRO';

export type TipoPagamentoPaciente =
  | 'PIX'
  | 'DINHEIRO'
  | 'CARTAO_CREDITO'
  | 'CARTAO_DEBITO';

export type TipoPaciente =
  | 'CONVENIO'
  | 'PARTICULAR'
  | 'MISTO';

export type ComoConheceu =
  | 'INDICACAO'
  | 'INSTAGRAM'
  | 'GOOGLE'
  | 'OUTRO';

// ==========================================
// OBJECT EMBEDDEDS / VALUE OBJECTS
// ==========================================

export interface Endereco {
  cep?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
}

export type FaceDenteEnum =
  | 'MESIAL'
  | 'DISTAL'
  | 'OCLUSAL'
  | 'VESTIBULAR'
  | 'PALATINA'
  | 'LINGUAL'
  | 'INCISAL'
  | 'CERVICAL';

export interface DenteStatus {
  numeroDente?: string;
  condicao?: CondicaoDenteEnum;
  faces?: FaceDenteEnum[];
  observacao?: string;
}

// ==========================================
// MODELS / ENTITIES
// ==========================================

export type RoleEnum =
  | 'PROPRIETARIO'
  | 'SOCIO'
  | 'ADMINISTRADOR'
  | 'DENTISTA'
  | 'RECEPCIONISTA'
  | 'FINANCEIRO'
  | 'ESTOQUISTA'
  | 'AUXILIAR_CLINICO';

export type PermissaoEnum =
  | 'DASHBOARD'
  | 'PACIENTES'
  | 'DENTISTAS'
  | 'AGENDAMENTOS'
  | 'PROCEDIMENTOS'
  | 'ODONTOGRAMA'
  | 'ANAMNESE'
  | 'DOCUMENTOS'
  | 'FUNCIONARIOS'
  | 'ESTOQUE'
  | 'CONVENIOS'
  | 'AUDITORIA_FINANCEIRA'
  | 'EMITIR_NOTA_FISCAL'
  | 'USUARIOS_E_PERMISSOES'
  | 'CONFIGURACOES'
  | 'INTEGRACAO_GOOGLE_CALENDAR';

export interface User {
  id?: string;
  name?: string;
  email?: string;
  password?: string;
  /** Código legível da clínica (ex.: "odontosocorro") — vem do JWT. */
  clinicaCodigo?: string;
  /** Nome da clínica, quando o JWT trouxer a claim clinicaNome (usado nos relatórios exportados). */
  clinicaNome?: string;
  /** ID interno da clínica (ObjectId Mongo). */
  clinicaId?: string;
  role?: RoleEnum;
  permissoes?: PermissaoEnum[];
}

export interface Clinica {
  id?: string;
  codigo: string;
  nome: string;
  cnpj?: string;
  telefone?: string;
  emailContato?: string;
  endereco?: Endereco;
  ativo?: boolean;
  createdAt?: string;
}

export interface UsuarioPreferencesDTO {
  hideFinancialInfo?: boolean;
  /**
   * Valor gravado no servidor. O sistema só tem Claro ('light') e Escuro ('dark'); ausente ou qualquer outro valor
   * (como um antigo 'system') vale Claro (lib/tema: ehTema).
   */
  theme?: string;
}

/** Espelha StatusContaEnum do backend; ausente = ATIVO. */
export type StatusConta = 'ATIVO' | 'PENDENTE_ATIVACAO' | 'BLOQUEADO';

/** Funcionário ou dentista ativo da clínica que ainda não tem usuário (GET /api/usuarios/vinculos). */
export interface VinculoUsuarioDTO {
  id: string;
  nome: string;
  tipo: 'FUNCIONARIO' | 'DENTISTA';
}

export interface UsuarioDTO {
  id: string;
  name: string;
  email: string;
  role: RoleEnum;
  permissoes: PermissaoEnum[];
  /** Quais consultas esta pessoa envia ao Google (só proprietário/sócio mudam). Padrão SOMENTE_PROPRIO. */
  escopoGoogleCalendar?: EscopoGoogleCalendar;
  ativo: boolean;
  statusConta?: StatusConta;
  funcionarioId?: string;
  dentistaId?: string;
  /** Só o proprietário precisa confirmar o e-mail; ausente = nada a confirmar. */
  emailConfirmado?: boolean;
  createdAt?: string;
  preferences?: UsuarioPreferencesDTO;
}

export interface Agendamento {
  id?: string;
  pacienteId: string;
  dentistaId: string;
  procedimentoId?: string;
  tipoAgendamento?: TipoAgendamentoEnum;
  nomeProcedimento?: NomeProcedimentoEnum;
  valor?: number;
  tipoPagamento?: TipoPagamentoProcedimentoEnum;
  numeroParcelas?: number;
  dataPrimeiroPagamento?: string;
  dataHoraInicio: string;
  dataHoraFim: string;
  status: StatusAgendamentoEnum;
  observacoes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Anamnese {
  id?: string;
  pacienteId?: string;
  dentistaId?: string;
  dataPreenchimento?: string;
  queixaPrincipal?: string;
  historicoDental?: string;
  usaMedicamentos?: boolean;
  quaisMedicamentos?: string;
  temAlergia?: boolean;
  quaisAlergias?: string;
  doencasPreexistentes?: string;
  gestante?: boolean;
  fumante?: boolean;
  consumoAlcool?: boolean;
  historiaFamiliar?: string;
  observacoes?: string;
  createdAt?: string;
}

export interface ContaPagar {
  id?: string;
  descricao: string;
  categoria: CategoriaContaPagarEnum;
  fornecedor?: string;
  valor: number;
  tipoPagamento?: TipoPagamentoProcedimentoEnum;
  numeroParcelas?: number;
  parcelaAtual?: number;
  dataVencimento: string;
  dataPagamento?: string;
  status: StatusFinanceiroEnum;
  observacoes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ContaReceber {
  id?: string;
  pacienteId: string;
  procedimentoId?: string;
  descricao: string;
  valorTotal: number;
  valorPago?: number;
  formaPagamento: FormaPagamentoEnum;
  tipoPagamento?: TipoPagamentoProcedimentoEnum;
  numeroParcelas?: number;
  parcelaAtual?: number;
  dataVencimento: string;
  dataPagamento?: string;
  status: StatusFinanceiroEnum;
  observacoes?: string;
  /** Histórico de cada valor recebido (só leitura: o PUT ignora). null nas contas de antes do histórico. */
  recebimentos?: RecebimentoContaReceber[] | null;
  createdAt?: string;
  updatedAt?: string;
}

export type OrigemRecebimento = 'MANUAL' | 'EDICAO' | 'ASAAS';

/** Item de ContaReceber.recebimentos (docs/contrato-recebimentos-conta-receber.md). */
export interface RecebimentoContaReceber {
  id: string;
  /** Já sem o que foi devolvido em estorno parcial (`valorDevolvido`): não descontar de novo. */
  valor: number;
  /** Devolvido ao paciente em estorno parcial no Asaas; null se nada foi. */
  valorDevolvido?: number | null;
  /** Taxa do Asaas sobre o pagamento; null fora do Asaas ou enquanto a taxa não chegou. */
  taxaAsaas: number | null;
  /** O que fica para a clínica. null em recebimento antigo ou com a taxa do Asaas ainda por chegar: usar `valor`. */
  valorLiquido: number | null;
  forma: FormaPagamentoEnum | null;
  formaPrevista: FormaPagamentoEnum | null;
  formaConfere: boolean | null;
  /** 'AAAA-MM-DD': dia em que o paciente pagou. */
  data: string;
  /** 'AAAA-MM-DD': pago no Asaas, mas o dinheiro só cai neste dia (cartão). null quando já caiu. */
  creditoPrevistoEm?: string | null;
  origem: OrigemRecebimento;
  registradoPorUserId: string | null;
  registradoPorNome: string | null;
  asaasPaymentId: string | null;
  registradoEm: string;
  /** Estornado no Asaas ou contestado no cartão: já saiu do valorPago, fica só no histórico. */
  estornadoEm: string | null;
}

export type MotivoSaldoAsaasIndisponivel = 'SEM_CONEXAO' | 'CHAVE_RECUSADA' | 'ASAAS_INDISPONIVEL';

/** GET /api/financeiro/asaas/saldo (docs/contrato-caixa-financeiro.md). Sempre 200, mesmo sem saldo. */
export interface SaldoAsaasDTO {
  disponivel: boolean;
  saldo: number | null;
  /** LocalDateTime de Brasília em que o Asaas respondeu. */
  consultadoEm: string | null;
  motivo: MotivoSaldoAsaasIndisponivel | null;
}

/** GET /api/financeiro/versao: sobe a cada mudança em conta a receber ou a pagar da clínica. */
export interface VersaoFinanceiroDTO {
  versao: number;
  atualizadoEm: string | null;
}

export interface Convenio {
  id?: string;
  nome?: string;
  cnpj?: string;
  registroANS?: string;
  telefone?: string;
  email?: string;
  website?: string;
  nomeContato?: string;
  endereco?: Endereco;
  tabelaDePrecos?: string;
  coberturas?: NomeProcedimentoEnum[];
  percentualCobertura?: number;
  carenciaDias?: number;
  dataInicioContrato?: string;
  dataFimContrato?: string;
  limiteConsultasMes?: number;
  observacoes?: string;
  ativo?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Dentista {
  id?: string;
  nomeCompleto: string;
  cro: string;
  /** Opcional. Formato 000.000.000-00; nunca bloqueia o cadastro. */
  cpf?: string;
  especialidades?: EspecialidadeEnum[];
  email?: string;
  telefoneCelular?: string;
  sexo: SexoEnum;
  endereco?: Endereco;
  fotoUrl?: string;
  ativo?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Documento {
  id?: string;
  pacienteId?: string;
  tipo?: TipoDocumentoEnum;
  urlArquivo?: string;
  descricao?: string;
  dataUpload?: string;
}

export interface Estoque {
  id?: string;
  nomeMaterial?: string;
  categoria?: CategoriaEstoqueEnum;
  quantidadeAtual?: number;
  quantidadeMinima?: number;
  unidadeMedida?: string;
  fornecedor?: string;
  dataValidade?: string;
  valorCompra?: number;
  observacoes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Funcionario {
  id?: string;
  nomeCompleto: string;
  cpf: string;
  cargo: CargoFuncionarioEnum;
  email?: string;
  telefoneCelular?: string;
  sexo: SexoEnum;
  endereco?: Endereco;
  fotoUrl?: string;
  ativo?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Odontograma {
  id?: string;
  pacienteId?: string;
  dentistaId?: string;
  dentes?: DenteStatus[];
  dataAvaliacao?: string;
  observacoes?: string;
  createdAt?: string;
}

export interface Paciente {
  id?: string;
  nomeCompleto: string;
  cpf: string;
  rg?: string;
  /** 'YYYY-MM-DD'. Opcional: sem ela não há como saber se o paciente é menor de idade. */
  dataNascimento?: string;
  /** Responsável de paciente menor de idade; nome e CPF vão sempre em par. */
  responsavelNome?: string;
  responsavelCpf?: string;
  sexo: SexoEnum;
  estadoCivil?: EstadoCivil;
  profissao?: string;
  email?: string;
  telefoneCelular?: string;
  telefoneFixo?: string;
  nomeContatoEmergencia?: string;
  telefoneEmergencia?: string;
  endereco?: Endereco;
  tipoSanguineo?: string;
  numeroProntuario?: string;
  tipoPaciente: TipoPaciente;
  convenioId?: string;
  tipoPagamento?: TipoPagamentoPaciente;
  comoConheceu?: ComoConheceu;
  fotoUrl?: string;
  ativo?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type TipoPagamentoProcedimentoEnum = 'A_VISTA' | 'PARCELADO';

/** Corpo de POST /api/procedimentos/{id}/vincular-odontograma. Sem odontogramaId o backend resolve (vinculado, mais recente ou cria um mínimo). */
export interface VincularOdontogramaRequest {
  odontogramaId?: string;
  /** FDI permanente ou decíduo; fora disso a API devolve 400. */
  dente: string;
  faces?: FaceDenteEnum[];
  /** Só altera a condição se vier; nunca é deduzida. */
  condicao?: CondicaoDenteEnum;
}

export interface VincularOdontogramaResponse {
  procedimento: Procedimento;
  odontograma: Odontograma;
  dente: DenteStatus;
  odontogramaCriado: boolean;
}

export interface Procedimento {
  id?: string;
  pacienteId?: string;
  /** Vínculo opcional a um odontograma específico. */
  odontogramaId?: string;
  nomeProcedimento?: NomeProcedimentoEnum;
  descricao?: string;
  dente?: string;
  /** Faces do dente informado em `dente` (sem repetidas). Procedimentos antigos vêm com []. */
  faces?: FaceDenteEnum[];
  regiao?: RegiaoEnum;
  status?: StatusProcedimentoEnum;
  dataRealizacao?: string;
  valor?: number;
  tipoPagamento?: TipoPagamentoProcedimentoEnum;
  numeroParcelas?: number;
  dataPrimeiroPagamento?: string;
  numeroDeSessoes?: number;
  sessaoAtual?: number;
  observacoesTecnicas?: string;
  createdAt?: string;
  updatedAt?: string;
}

// ==========================================
// DTOs
// ==========================================

export interface LoginRequestDTO {
  /** Opcional: sem ele, o backend acha a clínica pelo e-mail + senha. */
  clinicaCodigo?: string;
  email: string;
  password: string;
}

export interface RegisterClinicaRequestDTO {
  clinicaCodigo: string;
  clinicaNome: string;
  cnpj?: string;
  telefone?: string;
  emailContato?: string;
  endereco?: Endereco;
  adminNome: string;
  adminEmail: string;
  adminPassword: string;
}

/** GET /auth/clinica-disponivel: só diz se o código está livre. */
export interface ClinicaDisponivelDTO {
  disponivel: boolean;
}

export interface AuthResponseDTO {
  token: string;
  emailConfirmado?: boolean;
}

export interface ClinicaOpcaoDTO {
  id: string;
  codigo: string;
  nome: string;
}

/** Login com a mesma senha em mais de uma clínica: o usuário escolhe onde entrar. */
export interface SelecaoClinicaDTO {
  status: 'SELECAO_CLINICA';
  ticket: string;
  clinicas: ClinicaOpcaoDTO[];
}

export type LoginResultadoDTO = AuthResponseDTO | SelecaoClinicaDTO;

export interface SelecionarClinicaRequestDTO {
  ticket: string;
  clinicaId: string;
}

export interface MensagemDTO {
  mensagem: string;
}

export interface RecuperarSenhaRequestDTO {
  email: string;
  clinicaCodigo?: string;
}

/** Espelha TipoTokenAuthEnum do backend. */
export type TipoTokenAuth = 'RESET_SENHA' | 'CONFIRMAR_EMAIL_DONO' | 'ATIVACAO_CONTA';

export interface ValidarTokenRequestDTO {
  token: string;
  tipo: TipoTokenAuth;
}

export interface ValidarTokenResponseDTO {
  valido: boolean;
  nomeUsuario?: string;
  clinicaNome?: string;
  clinicaCodigo?: string;
  /** Só no convite (ATIVACAO_CONTA): quem convidou. */
  nomeConvidante?: string;
}

/** POST /auth/ativar-conta: define a primeira senha e devolve o JWT (AuthResponseDTO). */
export interface AtivarContaRequestDTO {
  token: string;
  novaSenha: string;
}

/** POST /auth/validar-codigo-recuperacao: `codigo` são exatamente 6 dígitos, sem espaço nem hífen. */
export interface ValidarCodigoRecuperacaoRequestDTO {
  email: string;
  clinicaCodigo?: string;
  codigo: string;
}

/** O `ticket` vale 5 minutos, é de uso único e entra no `token` de POST /auth/redefinir-senha. */
export interface ValidarCodigoRecuperacaoResponseDTO {
  valido: boolean;
  ticket: string;
  nomeUsuario?: string;
  clinicaNome?: string;
  clinicaCodigo?: string;
}

export interface RedefinirSenhaRequestDTO {
  token: string;
  novaSenha: string;
}

export interface ConfirmarEmailRequestDTO {
  token: string;
}

/** `jaConfirmado` é opcional: se o backend o enviar, a tela mostra "E-mail já confirmado". */
export interface ConfirmarEmailResponseDTO {
  mensagem?: string;
  jaConfirmado?: boolean;
}

/** Filtro da listagem de funcionários e dentistas. Sem ele vêm só os ativos; INATIVOS é restrito a proprietário/sócio. */
export type SituacaoCadastro = 'ATIVOS' | 'INATIVOS';

export interface DentistaListagemDTO {
  id: string;
  nomeCompleto: string;
  cro: string;
  cpf?: string;
  especialidades: EspecialidadeEnum[];
  email: string;
  telefoneCelular: string;
  ativo: boolean;
  sexo?: SexoEnum;
  endereco?: Endereco;
  fotoUrl?: string;
}

export interface FuncionarioListagemDTO {
  id: string;
  nomeCompleto: string;
  cpf: string;
  cargo: CargoFuncionarioEnum;
  email: string;
  telefoneCelular: string;
  ativo: boolean;
  sexo?: SexoEnum;
  endereco?: Endereco;
  fotoUrl?: string;
}

export interface PacienteListagemDTO {
  id: string;
  nomeCompleto: string;
  cpf: string;
  email: string;
  telefoneCelular: string;
  ativo: boolean;
  /** Calculado pelo backend a partir da data de nascimento (< 18 anos). */
  menorDeIdade?: boolean;
  createdAt?: string;
  fotoUrl?: string;
}

// GET /api/pacientes/resumo?ids= — usado só para resolver id → nome
export interface PacienteResumo {
  id: string;
  nomeCompleto: string;
}

// Erro padronizado do backend (GlobalExceptionHandler.ErroPadrao)
// - Em validação (400 MethodArgumentNotValidException) `mensagem` vem como { campo: msg }
// - Em ResponseStatusException / RuntimeException `mensagem` vem como string
export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  erro: string;
  mensagem: string | Record<string, string>;
  path: string;
  /** Código estável, quando o backend tem um (ex.: 'FORA_DO_PLANO'); ausente nos demais erros. */
  codigo?: string;
}

// Resposta de Paginação do Spring Boot Data
export interface PageResponse<T> {
  content: T[];
  pageable: {
    pageNumber: number;
    pageSize: number;
    sort: {
      sorted: boolean;
      unsorted: boolean;
      empty: boolean;
    };
    offset: number;
    paged: boolean;
    unpaged: boolean;
  };
  last: boolean;
  totalPages: number;
  totalElements: number;
  size: number;
  number: number;
  sort: {
    sorted: boolean;
    unsorted: boolean;
    empty: boolean;
  };
  first: boolean;
  numberOfElements: number;
  empty: boolean;
}

// ---- Cadastros com dados a corrigir (GET /api/cadastros/pendencias) ----
export type EntidadePendencia = 'PACIENTE' | 'FUNCIONARIO' | 'DENTISTA' | 'CONVENIO' | 'CLINICA';

export interface PendenciaCampo {
  campo: string;
  valor?: string | null;
  motivo: string;
}

export interface PendenciaItem {
  entidade: EntidadePendencia;
  id: string;
  nome: string;
  campos: PendenciaCampo[];
}

export interface PendenciasCadastro {
  total: number;
  porEntidade: Partial<Record<EntidadePendencia, number>>;
  itens: PendenciaItem[];
}

// ---- Produtividade do painel (GET /api/dashboard/produtividade) ----
export type MetricaProdutividade =
  | 'CONSULTAS_REALIZADAS'
  | 'AGENDAMENTOS'
  | 'FALTAS'
  | 'COMPARECIMENTO'
  | 'CANCELAMENTOS'
  | 'NOVOS_PACIENTES'
  | 'FATURAMENTO'
  | 'TICKET_MEDIO'
  | 'A_RECEBER';

export type PeriodoProdutividade = 'SEMANA' | 'MES' | 'ANO' | 'TODOS';

export type UnidadeProdutividade = 'CONTAGEM' | 'MOEDA' | 'PERCENTUAL';

export interface PontoProdutividade {
  /** AAAA-MM-DD (primeiro dia do mês/ano nos agrupamentos por mês e ano). */
  chave: string;
  rotulo: string;
  rotuloSecundario: string | null;
  valor: number | null;
  anterior: number | null;
  semExpediente: boolean;
  futuro: boolean;
  detalhes: Record<string, number> | null;
}

export interface ProdutividadeDTO {
  metrica: MetricaProdutividade;
  periodo: PeriodoProdutividade;
  referencia: string;
  rotuloPeriodo: string;
  unidade: UnidadeProdutividade;
  total: number | null;
  totalAnterior: number | null;
  variacaoPercentual: number | null;
  textoVariacao: string | null;
  inadimplenciaHistorica?: { totalAtrasado: number; quantidadeTitulos: number } | null;
  pontos: PontoProdutividade[];
  anosDisponiveis: number[];
  metricasPermitidas: MetricaProdutividade[];
}

// ============ Google Calendar ============

/**
 * Quais consultas vão para o Google. Definido pelo proprietário/sócio em Usuários & Permissões (não se escolhe ao
 * conectar). SOMENTE_PROPRIO exige usuário vinculado a um dentista ativo.
 */
export type EscopoGoogleCalendar = 'TODOS_DA_CLINICA' | 'SOMENTE_PROPRIO';

/** Por que o usuário não pode iniciar a conexão agora (`null` quando pode). */
export type MotivoBloqueioGoogle = 'SEM_PERMISSAO' | 'SEM_DENTISTA_VINCULADO' | 'DENTISTA_INATIVO' | 'JA_CONECTADO';

export type SyncStatusGoogle = 'ATIVO' | 'PAUSADO_PELO_DONO' | 'REVOGADO_PELO_GOOGLE' | 'ERRO_AUTENTICACAO';

/** Conexão da clínica com o Google Calendar. O backend nunca devolve tokens. */
export interface ConexaoGoogleCalendar {
  id: string;
  userId: string;
  userNome?: string;
  escopo: EscopoGoogleCalendar;
  googleEmail?: string;
  googleCalendarId?: string;
  dentistaId?: string | null;
  syncStatus: SyncStatusGoogle;
  webhookAtivo: boolean;
  webhookExpiracao?: string | null;
  criadaEm?: string;
  atualizadaEm?: string;
  /** LocalDateTime ISO (sem fuso) da última sincronização concluída; null = nunca sincronizou. */
  ultimaSincronizacaoEm?: string | null;
  /** Há uma sincronização rodando agora. */
  sincronizando?: boolean;
  /** A última sincronização terminou com falha (pode tentar de novo). */
  ultimaSincronizacaoFalhou?: boolean;
}

/** Resposta (202) de POST /api/google-calendar/sincronizar. `jaEmAndamento` conta como sucesso. */
export interface GoogleCalendarSincronizacao {
  iniciada: boolean;
  jaEmAndamento: boolean;
  iniciadaEm?: string;
}

export interface GoogleCalendarStatus {
  /** O usuário logado tem a permissão INTEGRACAO_GOOGLE_CALENDAR. */
  permitido: boolean;
  /** false enquanto o backend usa credenciais de desenvolvimento (integração indisponível no ambiente). */
  configurada: boolean;
  conectado: boolean;
  conexao: ConexaoGoogleCalendar | null;
  /** O usuário pode iniciar a conexão agora. */
  podeConectar: boolean;
  motivoBloqueio: MotivoBloqueioGoogle | null;
}

export interface GoogleCalendarAuthUrl {
  url: string;
  escopo: EscopoGoogleCalendar;
  expiraEm: string;
}

// ============ Assinatura do Bokka (/api/assinatura, cobrança pelo Asaas) ============

/** Status já calculado para hoje pelo backend (statusEfetivo): o front nunca recalcula prazos. */
export type StatusAssinatura =
  | 'CORTESIA'
  | 'TRIAL'
  | 'TRIAL_EXPIRADO'
  | 'ATIVA'
  | 'INADIMPLENTE'
  | 'SUSPENSA'
  | 'CANCELAMENTO_AGENDADO'
  | 'CANCELADA';

export type PlanoAssinatura = 'START' | 'PRO' | 'MASTER';
export type CicloAssinatura = 'MENSAL' | 'ANUAL';

/** GET /api/assinatura. Datas 'AAAA-MM-DD'. `ultimaInvoiceUrl` só vem para proprietário/sócio. */
export interface AssinaturaResumoDTO {
  status: StatusAssinatura;
  /** TRIAL_EXPIRADO, SUSPENSA ou CANCELADA: as rotas operacionais respondem 402. */
  bloqueada: boolean;
  plano: PlanoAssinatura | null;
  ciclo: CicloAssinatura | null;
  trialFim: string | null;
  /** Só em TRIAL; 0 = último dia do teste. */
  diasRestantesTrial: number | null;
  acessoPagoAte: string | null;
  atrasadoDesde: string | null;
  /** Só em INADIMPLENTE; 0 = último dia antes da suspensão. */
  diasRestantesCarencia: number | null;
  proximoVencimento: string | null;
  ultimaInvoiceUrl: string | null;
  /** Proprietário ou sócio: assina, cancela e vê faturas. */
  podeGerenciar: boolean;
}

/** GET /api/assinatura/planos: preços e limites vêm só daqui. Limite nulo = ilimitado. */
export interface PlanoAssinaturaDTO {
  plano: PlanoAssinatura;
  nome: string;
  valorMensal: number;
  valorAnual: number;
  equivalenteMensalAnual: number;
  economiaAnual: number;
  limiteDentistas: number | null;
  limiteUsuarios: number | null;
  estoque: boolean;
  googleAgenda: boolean;
  /** Cobrança de pacientes pela conta Asaas da própria clínica. */
  asaasFinanceiro: boolean;
}

export type SyncStatusAsaasFinanceiro = 'ATIVO' | 'ERRO_AUTH' | 'DESCONECTADO';

export type TipoCobrancaAsaas = 'PIX' | 'BOLETO' | 'CREDIT_CARD';

/**
 * CRIANDO e INCERTA são estados internos de passagem (a cobrança está sendo criada no Asaas). CONTESTADA: chargeback do
 * cartão em disputa, com a baixa desfeita; pode voltar a CONFIRMADA e não impede gerar outra cobrança.
 */
export type StatusCobrancaAsaas =
  | 'CRIANDO'
  | 'INCERTA'
  | 'PENDENTE'
  | 'VENCIDA'
  | 'CONFIRMADA'
  | 'RECEBIDA'
  | 'CONTESTADA'
  | 'ESTORNADA'
  | 'REMOVIDA';

/**
 * Cobrança do paciente na conta Asaas da clínica (POST /api/financeiro/asaas/cobrancas e
 * GET /api/financeiro/asaas/cobrancas/conta/{contaReceberId}). `pix`/`boleto` vêm só com a cobrança em aberto; nulos em
 * aberto = o Asaas não respondeu a tempo (usar `linkPagamento`). No cartão são sempre nulos: só existe o `linkPagamento`.
 */
export interface CobrancaAsaasDTO {
  id: string;
  contaReceberId: string;
  tipo: TipoCobrancaAsaas;
  status: StatusCobrancaAsaas;
  valor: number;
  valorLiquido: number | null;
  taxaAsaas: number | null;
  vencimento: string;
  pagoEm: string | null;
  linkPagamento: string | null;
  boletoUrl: string | null;
  pix: { copiaECola: string; qrCodeBase64: string | null; expiraEm: string | null } | null;
  boleto: { linhaDigitavel: string; codigoBarras: string | null } | null;
  /** Pago no Asaas acima do saldo da conta: só o saldo foi somado (pode ser caso de devolução). */
  pagamentoEmDuplicidade: boolean;
  /** Quanto foi pago acima do saldo, descontado o que já foi devolvido. */
  valorExcedente?: number | null;
  /** 'AAAA-MM-DD': dia previsto para o dinheiro cair. Só com a cobrança CONFIRMADA. */
  creditoPrevistoEm?: string | null;
  /** Total devolvido em estornos parciais. Aqui `valor` e `valorLiquido` são os do pagamento, antes da devolução. */
  valorDevolvido?: number | null;
  criadaEm: string;
}

/**
 * Conta a receber do paciente com a cobrança Asaas mais recente (GET /api/financeiro/asaas/cobrancas/paciente/{id}).
 * Só lê o Bokka: para o Pix e a linha digitável, abrir a cobrança da conta.
 */
export interface ContaCobrancaPacienteDTO {
  contaReceberId: string;
  procedimentoId: string | null;
  descricao: string;
  valorTotal: number;
  valorPago: number;
  saldo: number;
  dataVencimento: string;
  dataPagamento: string | null;
  status: StatusFinanceiroEnum;
  parcelaAtual: number | null;
  numeroParcelas: number | null;
  cobranca: {
    id: string;
    tipo: TipoCobrancaAsaas;
    status: StatusCobrancaAsaas;
    valor: number;
    vencimento: string;
    pagoEm: string | null;
    linkPagamento: string | null;
    pagamentoEmDuplicidade: boolean;
    creditoPrevistoEm?: string | null;
    valorDevolvido?: number | null;
  } | null;
  /** Histórico de cada valor recebido; [] sem histórico. */
  recebimentos?: RecebimentoContaReceber[];
}

/**
 * Resposta das 3 rotas de /api/financeiro/asaas (status, conectar, desconectar). A chave nunca volta: só os 4 últimos
 * caracteres. `asaasRespondeu` false = dados da conta são os últimos guardados.
 */
export interface StatusAsaasFinanceiroDTO {
  conectado: boolean;
  ambiente: 'PRODUCAO' | 'SANDBOX';
  apiKeyUltimos4: string | null;
  contaNome: string | null;
  /** PENDING, AWAITING_APPROVAL, APPROVED ou REJECTED (do Asaas). */
  contaStatusKyc: string | null;
  /** null = não deu para saber agora. */
  municipioIntegrado: boolean | null;
  syncStatus: SyncStatusAsaasFinanceiro;
  conectadoEm: string | null;
  desconectadoEm: string | null;
  asaasRespondeu: boolean;
  /** Ação que o dono precisa fazer; mostrar como alerta. */
  aviso: string | null;
}

/** Item de GET /api/assinatura/faturas. `status` e `billingType` são os do Asaas. */
export interface FaturaAssinaturaDTO {
  id: string;
  plano: PlanoAssinatura | null;
  ciclo: CicloAssinatura | null;
  valor: number | null;
  status: string | null;
  billingType: string | null;
  dueDate: string | null;
  paidAt: string | null;
  invoiceUrl: string | null;
}

/** POST /api/assinatura/assinar: nunca leva preço, só plano e ciclo. */
export interface AssinarPayload {
  plano: PlanoAssinatura;
  ciclo: CicloAssinatura;
  nome: string;
  cpfCnpj: string;
  email: string;
  telefone?: string;
}

/** GET /api/assinatura/faturas/{id}/pagamento: Pix e boleto da fatura em aberto. `pix` e `boleto` vêm null quando o
 *  Asaas não oferece aquela forma, quando a consulta dela falhou ou quando a fatura já está no cartão. */
export interface PixFaturaDTO {
  /** PNG do QR Code em base64, sem o prefixo data:. */
  encodedImage: string | null;
  payload: string;
  expirationDate: string | null;
}

export interface BoletoFaturaDTO {
  /** Linha digitável, só dígitos. */
  identificationField: string;
  barCode: string | null;
  nossoNumero: string | null;
  bankSlipUrl: string | null;
}

export interface DadosPagamentoFaturaDTO {
  id: string;
  valor: number;
  status: string;
  dueDate: string;
  invoiceUrl: string;
  pix: PixFaturaDTO | null;
  boleto: BoletoFaturaDTO | null;
}

export interface CheckoutAssinaturaDTO {
  subscriptionId: string;
  paymentId: string;
  invoiceUrl: string;
  valor: number;
  vencimento: string;
  plano: PlanoAssinatura;
  ciclo: CicloAssinatura;
}

// ============ NFS-e pelo Asaas da clínica (docs/contrato-asaas-nfse.md) ============
// Certificado digital e senha da prefeitura ficam só no painel do Asaas: nenhum tipo aqui tem campo para eles.

/** Padrões de emissão gravados no Bokka. Alíquotas em percentual. */
export interface PadroesFiscaisDTO {
  /** Serviço da lista da prefeitura; null quando o código foi informado à mão (Portal Nacional). */
  servicoMunicipalId: string | null;
  servicoMunicipalCodigo: string | null;
  servicoMunicipalNome: string | null;
  iss: number | null;
  pis: number | null;
  cofins: number | null;
  csll: number | null;
  inss: number | null;
  ir: number | null;
  reterIss: boolean | null;
  descricaoPadrao: string | null;
  /** Último valor lido do Asaas; null = ainda não deu para saber. */
  suportaCancelamento: boolean | null;
  atualizadoPorNome: string | null;
  atualizadoEm: string | null;
}

/** PUT /api/financeiro/asaas/fiscal. Informe o id da lista ou o código manual, nunca os dois. */
export interface PadroesFiscaisPayload {
  servicoMunicipalId: string | null;
  servicoMunicipalCodigo: string | null;
  servicoMunicipalNome: string;
  iss: number;
  pis: number;
  cofins: number;
  csll: number;
  inss: number;
  ir: number;
  reterIss: boolean;
  descricaoPadrao: string;
}

/**
 * GET /api/financeiro/asaas/fiscal: situação lida no Asaas agora mais os padrões do Bokka. Os campos do Asaas valem
 * null quando não deu para saber; `aviso` traz o que o dono precisa fazer.
 */
export interface SituacaoFiscalDTO {
  asaasConectado: boolean;
  asaasRespondeu: boolean;
  /**
   * false: conta Asaas de pessoa física, que não emite NFS-e (aptaParaEmitir false e os demais campos do Asaas nulos);
   * true: pessoa jurídica; null: não deu para saber.
   */
  contaPessoaJuridica: boolean | null;
  municipioIntegrado: boolean | null;
  dadosFiscaisConfigurados: boolean | null;
  credencialPrefeituraEnviada: boolean | null;
  /** Credencial que o município exige (ex.: CERTIFICATE); null = nenhuma ou desconhecida. */
  tipoAutenticacao: string | null;
  suportaCancelamento: boolean | null;
  simplesNacional: boolean | null;
  regimeSimplesNacional: string | null;
  /** Orientação do Asaas sobre o código de serviço do município. */
  ajudaCodigoServico: string | null;
  padroes: PadroesFiscaisDTO | null;
  aptaParaEmitir: boolean;
  aviso: string | null;
}

export interface ServicoMunicipalDTO {
  id: string;
  descricao: string;
  aliquotaIss: number | null;
}

/** `listaDisponivel` false: a prefeitura não tem lista (Portal Nacional); código e nome são informados à mão. */
export interface ServicosMunicipaisDTO {
  servicos: ServicoMunicipalDTO[];
  temMais: boolean;
  total: number;
  pagina: number;
  tamanho: number;
  listaDisponivel: boolean;
  orientacao: string | null;
}

/** CRIANDO e INCERTA são internos do Bokka (reserva antes do Asaas e pedido sem resposta). */
export type StatusNotaFiscal =
  | 'CRIANDO'
  | 'INCERTA'
  | 'AGENDADA'
  | 'SINCRONIZADA'
  | 'AUTORIZADA'
  | 'CANCELANDO'
  | 'CANCELADA'
  | 'CANCELAMENTO_RECUSADO'
  | 'ERRO';

/** COBRANCA_ASAAS: valor pago por uma cobrança do Asaas. AVULSA: houve recebimento manual. */
export type OrigemNotaFiscal = 'COBRANCA_ASAAS' | 'AVULSA';

export type AlertaNotaFiscal = 'ESTORNO' | 'CHARGEBACK';

/** POST /api/financeiro/asaas/notas. Sem valor, vale o recebido; sem descrição, a padrão da clínica. */
export interface EmitirNotaFiscalPayload {
  contaReceberId: string;
  valor?: number;
  descricao?: string;
}

export interface NotaFiscalDTO {
  id: string;
  contaReceberId: string;
  pacienteId: string | null;
  origem: OrigemNotaFiscal;
  status: StatusNotaFiscal;
  valor: number;
  dataCompetencia: string | null;
  descricao: string | null;
  numero: string | null;
  codigoVerificacao: string | null;
  rpsSerie: string | null;
  rpsNumero: string | null;
  pdfUrl: string | null;
  xmlUrl: string | null;
  /** Mensagem da prefeitura, já sem números de documento. */
  mensagemPrefeitura: string | null;
  podeCancelar: boolean;
  /** Pagamento estornado ou contestado depois da nota: a clínica decide se cancela. */
  alerta: AlertaNotaFiscal | null;
  alertaMensagem: string | null;
  emitidaPorNome: string | null;
  emitidaEm: string | null;
  canceladaPorNome: string | null;
  canceladaEm: string | null;
  atualizadaEm: string | null;
  aviso: string | null;
}

/** GET /api/financeiro/asaas/notas/conta/{id}: notas da conta e a prévia da próxima. */
export interface NotasDaContaDTO {
  contaReceberId: string;
  valorRecebido: number;
  origem: OrigemNotaFiscal | null;
  /** Motivo quando não dá para emitir; null = pode emitir. */
  bloqueio: string | null;
  /** A clínica está apta no Asaas; null quando não deu para confirmar agora. */
  aptaParaEmitir: boolean | null;
  /** Aviso curto sobre a aptidão (sem dados da configuração), para quem não é gestor. */
  avisoEmissao: string | null;
  /** Descrição padrão da clínica (ou "Prestação de serviços odontológicos"); nunca nula. */
  descricaoPadrao: string;
  notas: NotaFiscalDTO[];
}

export interface PaginaNotasFiscaisDTO {
  notas: NotaFiscalDTO[];
  total: number;
  pagina: number;
  tamanho: number;
}

export interface FiltroNotasFiscais {
  pacienteId?: string;
  contaReceberId?: string;
  /** Data de competência, yyyy-MM-dd. */
  de?: string;
  ate?: string;
  pagina?: number;
  tamanho?: number;
}
