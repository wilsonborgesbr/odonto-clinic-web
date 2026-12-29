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
  /** Repasse de comissão a dentista parceiro (lançado pelo pagamento do fechamento). */
  | 'COMISSAO'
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

/** Corpo da baixa manual (PATCH /api/contas-receber/{id}/pagamento). Sem `data`, o backend usa hoje; data futura dá 400. */
export interface RegistrarRecebimentoRequest {
  valor: number;
  formaPagamento: FormaPagamentoEnum;
  /** AAAA-MM-DD */
  data?: string;
}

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
  | 'TABELA_PRECOS'
  | 'USUARIOS_E_PERMISSOES'
  | 'CONFIGURACOES'
  | 'INTEGRACAO_GOOGLE_CALENDAR';

export interface User {
  id?: string;
  name?: string;
  email?: string;
  password?: string;
  /** Nome da clínica, quando o JWT trouxer a claim clinicaNome (usado nos relatórios exportados). */
  clinicaNome?: string;
  /** ID interno da clínica (ObjectId Mongo). */
  clinicaId?: string;
  role?: RoleEnum;
  permissoes?: PermissaoEnum[];
}

export interface Clinica {
  id?: string;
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
  /** Último envio da foto de perfil (só leitura); null sem foto. */
  fotoAtualizadaEm?: string | null;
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
  /** false = e-mail ainda não confirmado (cadastro do dono ou troca de e-mail da conta); ausente = nada a confirmar. */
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
  /** Confirmação pelo WhatsApp (só leitura): limpos quando a data ou a hora mudam. */
  confirmacaoEnviadaEm?: string | null;
  confirmacaoEnviadaPor?: string | null;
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
  /**
   * Dentista da conta (comissão e faturamento por dentista). null nas contas antigas. Na edição: ausente mantém, texto
   * vazio desvincula.
   */
  dentistaId?: string | null;
  /** Só leitura: o percentual de comissão retratado quando a conta ganhou o dentista. */
  percentualComissaoAplicado?: number | null;
  /** Só leitura (seção 32): de onde veio o percentual retratado; null nos retratos anteriores à etapa 2. */
  origemPercentualComissao?: OrigemPercentual | null;
  /** Só leitura (seção 36): valor fixo do atendimento inteiro, quando a comissão é por valor fixo. */
  valorFixoComissaoCentavos?: number | null;
  /** Só leitura (seção 36): a parte do valor fixo que cabe a esta parcela. */
  valorFixoDaParcelaCentavos?: number | null;
  /** Histórico de cada valor recebido (só leitura: o PUT ignora). null nas contas de antes do histórico. */
  recebimentos?: RecebimentoContaReceber[] | null;
  /** Conta paga pela operadora (contrato-tabela-convenio, 7.2). No PUT: ausente mantém, texto vazio remove. */
  convenioId?: string | null;
  /** Só leitura: o que a operadora deixou de pagar, baixado como glosa. */
  valorGlosado?: number | null;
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
  /** Só leitura: lote da baixa por convênio; null nas baixas comuns. */
  loteId?: string | null;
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
  /** Só leitura (contrato-tabela-convenio, seção 1): muda só por PUT /tabela-valores. */
  tabelaVigenteDesde?: string | null;
  tabelaAlteradaPor?: string | null;
  tabelaAlteradaEm?: string | null;
  tabelaValores?: ItemTabelaConvenio[];
  /** Dias entre o atendimento e o vencimento da conta do convênio (0 a 365). Nulo vale 30. */
  prazoRecebimentoDias?: number | null;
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

/** Valor de um procedimento na tabela do convênio, em centavos. */
export interface ItemTabelaConvenio {
  nomeProcedimento: NomeProcedimentoEnum;
  valorCentavos: number;
  codigoTuss: string | null;
}

/** GET /api/contas-receber/convenios/resumo (contrato-tabela-convenio, 7.4). Valores em reais. */
export interface TotaisReceberConvenio {
  emAberto: number;
  vencido: number;
  contasEmAberto: number;
  recebidoNoPeriodo: number;
  glosadoNoPeriodo: number;
}

export interface ReceberPorConvenio extends TotaisReceberConvenio {
  convenioId: string;
  convenioNome: string;
  ativo: boolean;
}

export interface ResumoReceberConvenios {
  de: string;
  ate: string;
  convenios: ReceberPorConvenio[];
  totais: TotaisReceberConvenio;
}

/** POST /api/contas-receber/convenios/{convenioId}/baixa-lote (7.5). */
export interface BaixaLoteConvenioRequest {
  data: string;
  formaPagamento: FormaPagamentoEnum;
  valorTotal: number;
  itens: { contaReceberId: string; valor: number; glosarDiferenca?: boolean }[];
}

export interface BaixaLoteConvenioResponse {
  loteId: string;
  convenioId: string;
  data: string;
  formaPagamento: FormaPagamentoEnum;
  valorTotal: number;
  valorGlosado: number;
  contas: ContaReceber[];
}

export interface SalvarTabelaConvenioRequest {
  tabelaVigenteDesde: string | null;
  itens: ItemTabelaConvenio[];
}

/** GET /api/procedimentos/valor-sugerido: campos de valor nulos sem convênio ou fora da tabela. */
export interface ValorSugeridoDTO {
  convenioId: string | null;
  convenioNome: string | null;
  nomeProcedimento: NomeProcedimentoEnum;
  valorCentavos: number | null;
  codigoTuss: string | null;
  tabelaVigenteDesde: string | null;
  /** De onde veio o valor: tabela do convênio, tabela particular da clínica ou nenhuma (null). */
  origem?: 'CONVENIO' | 'PARTICULAR' | null;
}

/** GET e PUT /api/clinica/tabela-valores-particular (seção 8). */
export interface TabelaParticularDTO {
  tabelaVigenteDesde: string | null;
  itens: ItemTabelaConvenio[];
  /** Quem gravou a tabela por último e quando (seção 9.2); nulos em tabela gravada antes disso. */
  tabelaAlteradaPor?: string | null;
  tabelaAlteradaEm?: string | null;
}

/** POST .../tabela-valores/reajuste (seção 9.1). `simular: true` devolve a prévia sem gravar. */
export interface ReajusteTabelaRequest {
  percentual: number;
  especialidade?: EspecialidadeEnum;
  tabelaVigenteDesde?: string;
  simular: boolean;
}

/** Versão anterior de uma tabela (seção 9.2): resumo da lista e, no detalhe, os itens. */
export interface VersaoTabelaResumo {
  id: string;
  vigenteDesde: string | null;
  vigenteAte: string | null;
  quantidadeItens: number;
  alteradaPor: string | null;
  alteradaEm: string | null;
}

export interface VersaoTabelaDetalhe extends VersaoTabelaResumo {
  itens: ItemTabelaConvenio[];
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
  /** Último envio da foto (só leitura); null sem foto. Versão do endereço da imagem. */
  fotoAtualizadaEm?: string | null;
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
  /** Último envio da foto (só leitura); null sem foto. Versão do endereço da imagem. */
  fotoAtualizadaEm?: string | null;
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
  /** Dados da carteirinha, só para paciente de convênio ou misto. Opcionais; texto vazio vira nulo no backend. */
  numeroCarteirinha?: string | null;
  /** Nome do plano dentro do convênio. */
  planoConvenio?: string | null;
  /** 'AAAA-MM-DD'. Data passada é aceita (carteirinha vencida). */
  validadeCarteirinha?: string | null;
  /** Titular, quando o paciente é dependente. */
  titularConvenio?: string | null;
  tipoPagamento?: TipoPagamentoPaciente;
  comoConheceu?: ComoConheceu;
  fotoUrl?: string;
  /** Último envio da foto (só leitura); null sem foto. Versão do endereço da imagem. */
  fotoAtualizadaEm?: string | null;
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
  /** Convênio do procedimento (vazio é particular). Paciente CONVENIO recebe o do paciente. */
  convenioId?: string | null;
  valor?: number;
  tipoPagamento?: TipoPagamentoProcedimentoEnum;
  numeroParcelas?: number;
  dataPrimeiroPagamento?: string;
  /** Só leitura: preenchidos quando o procedimento nasceu da aprovação de um orçamento. */
  orcamentoId?: string | null;
  orcamentoNumero?: number | null;
  aprovadoEm?: string | null;
  numeroDeSessoes?: number;
  sessaoAtual?: number;
  observacoesTecnicas?: string;
  /**
   * Dentista do procedimento (nasce com o do agendamento). null nos antigos. Na edição: ausente mantém, texto vazio
   * desvincula. O percentual de comissão não vem aqui: só pelas rotas de comissão.
   */
  dentistaId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

// ==========================================
// DTOs
// ==========================================

/** Conta única (docs/contrato-conta-unica.md): só e-mail e senha; o código da clínica não existe mais no login. */
export interface LoginRequestDTO {
  email: string;
  password: string;
}

/** O código da clínica é gerado e guardado só no backend (docs/contrato-conta-unica.md, seção 6). */
export interface RegisterClinicaRequestDTO {
  clinicaNome: string;
  cnpj?: string;
  telefone?: string;
  emailContato?: string;
  endereco?: Endereco;
  adminNome: string;
  adminEmail: string;
  adminPassword: string;
}

export interface AuthResponseDTO {
  token: string;
  emailConfirmado?: boolean;
}

export interface ClinicaOpcaoDTO {
  id: string;
  nome: string;
  /** Versão do logotipo (null sem logotipo): vai no ?v= de GET /auth/clinicas/{id}/logotipo. */
  logotipoAtualizadoEm?: string | null;
}

/** GET /auth/minhas-clinicas: só vínculos ativos em clínicas ativas; `atual` marca a clínica da sessão. */
export interface MinhaClinicaDTO extends ClinicaOpcaoDTO {
  atual: boolean;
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
  /** Só no convite (ATIVACAO_CONTA): quem convidou. */
  nomeConvidante?: string;
  /** Só no convite: o e-mail já tem conta no Bokka (a pessoa confirma com a senha atual em vez de criar uma). */
  contaExistente?: boolean;
}

/**
 * POST /auth/ativar-conta (devolve o JWT da clínica do convite). Sem conta: `novaSenha` cria a conta.
 * Com conta: `senha` é a senha atual da conta, que não muda.
 */
export interface AtivarContaRequestDTO {
  token: string;
  novaSenha?: string;
  senha?: string;
}

/** POST /auth/validar-codigo-recuperacao: `codigo` são exatamente 6 dígitos, sem espaço nem hífen. */
export interface ValidarCodigoRecuperacaoRequestDTO {
  email: string;
  codigo: string;
}

/** O `ticket` vale 5 minutos, é de uso único e entra no `token` de POST /auth/redefinir-senha. */
export interface ValidarCodigoRecuperacaoResponseDTO {
  valido: boolean;
  ticket: string;
  nomeUsuario?: string;
  clinicaNome?: string;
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
  /** Último envio da foto (só leitura); null sem foto. Versão do endereço da imagem. */
  fotoAtualizadaEm?: string | null;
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
  /** Último envio da foto (só leitura); null sem foto. Versão do endereço da imagem. */
  fotoAtualizadaEm?: string | null;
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
  /** Último envio da foto (só leitura); null sem foto. Versão do endereço da imagem. */
  fotoAtualizadaEm?: string | null;
}

// GET /api/pacientes/resumo?ids= — usado só para resolver id → nome
export interface PacienteResumo {
  id: string;
  nomeCompleto: string;
  /** telefoneCelular do cadastro (null se vazio). */
  pacienteCelular?: string | null;
  /** Versão da foto do paciente: null sem foto. */
  fotoAtualizadaEm?: string | null;
}

// Erro padronizado do backend (GlobalExceptionHandler.ErroPadrao)
// - Em validação (400 MethodArgumentNotValidException) `mensagem` vem como { campo: msg }
// - Em ResponseStatusException / RuntimeException `mensagem` vem como string
// ============ Exclusão definitiva de paciente (docs/contrato-exclusao-paciente.md) ============

export interface ResumoExclusaoPaciente {
  pacienteId: string;
  nome: string;
  dataNascimento: string | null;
  consultas: number;
  consultasFuturas: number;
  evolucoes: number;
  anamneses: number;
  odontogramas: number;
  documentos: number;
  documentosExternos: number;
  orcamentos: number;
  procedimentos: number;
  foto: boolean;
  eventosGoogle: number;
  recebido: number;
  aReceberPaciente: number;
  aReceberConvenio: number;
  cobrancasAbertas: { valor: number; vencimento: string }[];
  asaasDesconectado: boolean;
  creditoCartaoACair: number;
  notasAutorizadas: string[];
  comissoesEmAberto: { dentistaId: string; dentistaNome: string; valor: number }[];
  comissoesFechadas: boolean;
  impedimentos: { codigo: 'NOTA_EM_PROCESSAMENTO' | 'EXCLUSAO_EM_ANDAMENTO'; mensagem: string }[];
  versaoResumo: string;
}

export interface ExclusaoPacienteRequest {
  nomeDigitado: string;
  versaoResumo: string;
  cobrancasCanceladasPorFora: boolean;
}

export interface ExclusaoPacienteResposta {
  exclusaoId: string;
  situacao: 'CONCLUIDA' | 'EM_ANDAMENTO';
  pendencias: ('GOOGLE' | 'FOTO' | 'ASAAS_CLIENTE')[];
}

/** Recebimentos de pacientes excluídos, somados por mês e sem a identificação do paciente. */
export interface RecebimentoSemPaciente {
  /** 'AAAA-MM' */
  mes: string;
  liquido: number;
}

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  erro: string;
  mensagem: string | Record<string, string>;
  path: string;
  /** Código estável, quando o backend tem um (ex.: 'FORA_DO_PLANO'); ausente nos demais erros. */
  codigo?: string;
  /** Só no 409 `ENVIO_JA_USADO`, e só quando o registro da chave é do próprio usuário. */
  registroId?: string;
  /** Só no 409 `CPF_DE_FICHA_INATIVA`: a ficha inativa que tem o CPF. */
  pacienteId?: string;
}

/** Eventos que o Bokka não alcança no Google, por dono da agenda (docs/contrato-exclusao-paciente.md). */
export interface PendenciaGoogle {
  usuarioId: string;
  usuarioNome: string;
  eventos: { exclusaoId: string; eventoId: string; inicio: string }[];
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
  /** A clínica tem recebimentos de pacientes excluídos, que entram nos totais. */
  podeIncluirPacientesExcluidos?: boolean;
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
  /** DRE, fluxo de caixa detalhado, comparativo entre dentistas e a versão completa de faturamento e inadimplência. */
  relatoriosAvancados?: boolean;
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

// ============ Relatórios (GET /api/relatorios, docs/contrato-modulo-relatorios.md) ============

export type ComparacaoRelatorio = 'NENHUM' | 'ANTERIOR' | 'CUSTOM';
export type GranularidadeRelatorio = 'MES' | 'DIA';
/** RESUMIDO: plano Start (faturamento e inadimplência sem os campos avançados). */
export type ModoRelatorio = 'COMPLETO' | 'RESUMIDO';
/** Origem do recebimento no relatório: MANUAL inclui as baixas pela edição e as anteriores ao histórico. */
export type OrigemRelatorio = 'MANUAL' | 'ASAAS';
export type FaixaAtraso = 'ATE_30' | '31_60' | '61_90' | 'MAIS_90';
export type FiltroFaixaAtraso = 'TODAS' | FaixaAtraso;

/** Datas AAAA-MM-DD, os dois dias inclusos. */
export interface PeriodoRelatorio {
  de: string;
  ate: string;
}

/** Ponto de série: `chave` AAAA-MM-DD (dia) ou AAAA-MM (mês); `inicio` e `fim` são os dias dele dentro do período. */
export interface PontoSerieRelatorio {
  chave: string;
  inicio: string;
  fim: string;
}

// ---- Produtividade por dentista

export interface IndicadoresAgenda {
  agendamentos: number;
  realizadas: number;
  faltas: number;
  canceladas: number;
  emAberto: number;
  /** 0 a 100; null sem realizadas nem faltas. */
  comparecimento: number | null;
  pacientesAtendidos: number;
}

/** Porcentagem sobre o anterior; `comparecimento` em pontos percentuais. */
export interface VariacaoAgenda {
  agendamentos: number | null;
  realizadas: number | null;
  faltas: number | null;
  canceladas: number | null;
  comparecimento: number | null;
  pacientesAtendidos: number | null;
}

export interface ProdutividadeDentistaRelatorio {
  dentistaId: string;
  /** null quando o cadastro do dentista não existe mais. */
  nome: string | null;
  ativo: boolean;
  atual: IndicadoresAgenda;
  anterior: IndicadoresAgenda | null;
  variacao: VariacaoAgenda | null;
}

export interface RelatorioProdutividadeDentistasDTO {
  periodo: PeriodoRelatorio;
  periodoAnterior: PeriodoRelatorio | null;
  totais: IndicadoresAgenda;
  anterior: IndicadoresAgenda | null;
  variacao: VariacaoAgenda | null;
  dentistas: ProdutividadeDentistaRelatorio[];
}

// ---- Faturamento

/** No modo RESUMIDO, `receitaBruta` e `taxas` vêm null. */
export interface TotaisFaturamento {
  receitaBruta: number | null;
  taxas: number | null;
  receitaLiquida: number;
  recebimentos: number;
  pacientesPagantes: number;
  /** null sem pacientes pagantes. */
  ticketMedio: number | null;
}

export interface VariacaoFaturamento {
  receitaBruta: number | null;
  taxas: number | null;
  receitaLiquida: number | null;
  recebimentos: number | null;
  pacientesPagantes: number | null;
  ticketMedio: number | null;
}

export interface PontoFaturamento extends PontoSerieRelatorio {
  receitaBruta: number | null;
  taxas: number | null;
  receitaLiquida: number;
  recebimentos: number;
}

export interface FaturamentoPorForma {
  /** null: baixa antiga que não informou a forma ("Não informada"). */
  forma: FormaPagamentoEnum | null;
  receitaBruta: number;
  taxas: number;
  receitaLiquida: number;
  recebimentos: number;
  /** Sobre a receita líquida; null quando ela é zero. */
  participacao: number | null;
}

export interface FaturamentoPorOrigem {
  origem: OrigemRelatorio;
  receitaBruta: number;
  taxas: number;
  receitaLiquida: number;
  recebimentos: number;
  participacao: number | null;
}

/** Só informativo: nada daqui entra nem sai da receita. */
export interface EstornosFaturamento {
  totais: number;
  valorTotais: number;
  parciais: number;
  valorParciais: number;
}

export interface RelatorioFaturamentoDTO {
  /** A clínica tem recebimentos de pacientes excluídos, que entram nos totais. */
  podeIncluirPacientesExcluidos?: boolean;
  modo: ModoRelatorio;
  periodo: PeriodoRelatorio;
  periodoAnterior: PeriodoRelatorio | null;
  granularidade: GranularidadeRelatorio;
  formaPagamento: FormaPagamentoEnum | null;
  origem: OrigemRelatorio | null;
  totais: TotaisFaturamento;
  anterior: TotaisFaturamento | null;
  variacao: VariacaoFaturamento | null;
  serie: PontoFaturamento[];
  porForma: FaturamentoPorForma[] | null;
  porOrigem: FaturamentoPorOrigem[] | null;
  estornos: EstornosFaturamento | null;
}

// ---- Fluxo de caixa

/** Com incluirPrevisto=false, os campos de previsto vêm null. */
export interface TotaisFluxoCaixa {
  entradas: number;
  saidas: number;
  resultado: number;
  previstoReceber: number | null;
  previstoPagar: number | null;
  resultadoPrevisto: number | null;
}

export interface PontoFluxoCaixa extends PontoSerieRelatorio {
  entradas: number;
  saidas: number;
  resultado: number;
  /** Começa em zero no início do período: não é o saldo do banco. */
  saldoAcumulado: number;
  previstoReceber: number | null;
  previstoPagar: number | null;
  saldoProjetado: number | null;
}

export interface RelatorioFluxoCaixaDTO {
  /** A clínica tem recebimentos de pacientes excluídos, que entram nos totais. */
  podeIncluirPacientesExcluidos?: boolean;
  periodo: PeriodoRelatorio;
  granularidade: GranularidadeRelatorio;
  incluirPrevisto: boolean;
  totais: TotaisFluxoCaixa;
  /** Já contou nas entradas, mas o Asaas só credita depois de hoje. Posição de agora, da clínica inteira. */
  aCreditarNoCartao: { valor: number; quantidade: number };
  serie: PontoFluxoCaixa[];
}

// ---- DRE gerencial (regime de caixa)

export interface DespesaDre {
  categoria: CategoriaContaPagarEnum;
  valor: number;
  /** null com receita líquida zero ("Não se aplica"). */
  percentualReceita: number | null;
}

export interface ResultadoDre {
  receitaBruta: number;
  taxasRecebimento: number;
  receitaLiquida: number;
  /** Todas as categorias (inclusive COMISSAO, da Fase 3), na ordem do contrato. */
  despesas: DespesaDre[];
  totalDespesas: number;
  resultado: number;
  /** null com receita líquida zero ("Não se aplica"). */
  margem: number | null;
}

/** `margem` em pontos percentuais; o resto em porcentagem sobre o anterior. */
export interface VariacaoDre {
  receitaBruta: number | null;
  taxasRecebimento: number | null;
  receitaLiquida: number | null;
  totalDespesas: number | null;
  resultado: number | null;
  margem: number | null;
}

export interface MesDre extends PontoSerieRelatorio {
  receitaBruta: number;
  taxasRecebimento: number;
  receitaLiquida: number;
  totalDespesas: number;
  resultado: number;
  margem: number | null;
}

export interface RelatorioDreDTO {
  /** A clínica tem recebimentos de pacientes excluídos, que entram nos totais. */
  podeIncluirPacientesExcluidos?: boolean;
  regime: 'CAIXA';
  periodo: PeriodoRelatorio;
  periodoAnterior: PeriodoRelatorio | null;
  atual: ResultadoDre;
  anterior: ResultadoDre | null;
  variacao: VariacaoDre | null;
  meses: MesDre[];
}

// ---- Inadimplência

export interface TituloEmAtraso {
  contaId: string;
  pacienteId: string | null;
  /** null quando o cadastro do paciente não existe mais. */
  pacienteNome: string | null;
  parcelaAtual: number | null;
  numeroParcelas: number | null;
  dataVencimento: string;
  /** Sempre contado até hoje. */
  diasAtraso: number;
  /** null no modo RESUMIDO. */
  faixa: FaixaAtraso | null;
  valorTotal: number;
  valorPago: number;
  saldo: number;
}

export interface FaixaInadimplencia {
  faixa: FaixaAtraso;
  valor: number;
  titulos: number;
}

export interface RelatorioInadimplenciaDTO {
  modo: ModoRelatorio;
  hoje: string;
  /** Data de corte. */
  ate: string;
  totais: { valorEmAtraso: number; titulos: number; pacientes: number };
  /** null no modo RESUMIDO; `percentual` null quando nada venceu até a data de corte. */
  taxa: { percentual: number | null; valorVencido: number } | null;
  faixas: FaixaInadimplencia[] | null;
  faixa: FiltroFaixaAtraso | null;
  titulos: {
    itens: TituloEmAtraso[];
    pagina: number;
    tamanho: number;
    totalItens: number;
    totalPaginas: number;
  };
}

// ============ RELATÓRIOS DA FASE 2 (docs/contrato-modulo-relatorios.md, seções 8 a 11) ============

/** Página da lista de um relatório. */
export interface PaginaRelatorio<T> {
  itens: T[];
  pagina: number;
  tamanho: number;
  totalItens: number;
  totalPaginas: number;
}

export interface LinhaProcedimentoRelatorio {
  /** null = sem tipo informado. */
  procedimento: NomeProcedimentoEnum | null;
  orcamentos: number;
  valorOrcado: number;
  convertidos: number;
  valorConvertido: number;
  /** null sem orçamentos. */
  taxaConversao: number | null;
  concluidos: number;
  valorConcluido: number;
}

export interface RelatorioProcedimentosDTO {
  periodo: PeriodoRelatorio;
  totais: {
    orcamentos: number;
    valorOrcado: number;
    convertidos: number;
    valorConvertido: number;
    taxaConversao: number | null;
    concluidos: number;
    valorConcluido: number;
    /** Orçamentos do período concluídos sem data de realização (fora de `concluidos`). */
    concluidosSemData: number;
    /** Aprovados por orçamento que ainda não têm consulta (já contam em `convertidos`). */
    aprovadosSemAgenda?: number;
    /** Os 5 status, sempre na mesma ordem. */
    porStatus: { status: StatusProcedimentoEnum; quantidade: number }[];
  };
  procedimentos: LinhaProcedimentoRelatorio[];
}

export type MesesSemConsulta = 6 | 12;

export interface PacienteInativoRelatorio {
  pacienteId: string;
  /** null quando o cadastro não existe mais. */
  pacienteNome: string | null;
  ultimaConsulta: string;
  diasSemConsulta: number;
  consultasRealizadas: number;
}

export interface RelatorioRetencaoDTO {
  periodo: PeriodoRelatorio;
  hoje: string;
  semConsultaHa: MesesSemConsulta;
  semConsultaDesde: string;
  totais: {
    pacientesAtendidos: number;
    consultasRealizadas: number;
    pacientesComRetorno: number;
    taxaRetorno: number | null;
  };
  /** Não depende do período. */
  inativos: PaginaRelatorio<PacienteInativoRelatorio>;
}

export type CanalOrigemPaciente = ComoConheceu | 'NAO_INFORMADO';

/** Dinheiro e pagantes vêm null para quem não tem AUDITORIA_FINANCEIRA (`receitaVisivel: false`). */
export interface CanalOrigemRelatorio {
  canal: CanalOrigemPaciente;
  novosPacientes: number;
  participacaoNovos: number | null;
  pacientesPagantes: number | null;
  receitaLiquida: number | null;
  receitaLiquidaNovos: number | null;
  participacaoReceita: number | null;
}

export interface RelatorioOrigemPacientesDTO {
  /** A clínica tem recebimentos de pacientes excluídos, que entram nos totais. */
  podeIncluirPacientesExcluidos?: boolean;
  periodo: PeriodoRelatorio;
  receitaVisivel: boolean;
  totais: {
    novosPacientes: number;
    pacientesPagantes: number | null;
    receitaLiquida: number | null;
    receitaLiquidaNovos: number | null;
  };
  /** Os 5 canais, sempre na mesma ordem. */
  canais: CanalOrigemRelatorio[];
}

export type FaixaValidadeEstoque = 'VENCIDO' | 'ATE_30' | '31_60' | '61_90';

export interface ItemEstoqueRelatorio {
  id: string;
  nomeMaterial: string;
  categoria: CategoriaEstoqueEnum | null;
  quantidadeAtual: number | null;
  quantidadeMinima: number | null;
  unidadeMedida: string | null;
  dataValidade: string | null;
  /** Negativo quando já venceu; null sem validade. */
  diasParaVencer: number | null;
  valorImobilizado: number;
}

export interface RelatorioEstoqueDTO {
  hoje: string;
  totais: { itens: number; valorImobilizado: number; abaixoDoMinimo: number; vencidos: number; aVencerEm90Dias: number };
  /** As 9 categorias, na ordem do cadastro de estoque. */
  porCategoria: { categoria: CategoriaEstoqueEnum; itens: number; valorImobilizado: number; participacao: number | null }[];
  /** As 4 faixas, sempre nesta ordem. */
  validade: { faixa: FaixaValidadeEstoque; itens: number; valorImobilizado: number }[];
  /** Até 200 itens; `total` é a contagem completa. */
  abaixoDoMinimo: { itens: ItemEstoqueRelatorio[]; total: number };
  validadeProxima: { itens: ItemEstoqueRelatorio[]; total: number };
}

// ==========================================
// Relatórios, Fase 3: comissões e faturamento por dentista (contrato, seções 14 a 23)
// ==========================================

export type BaseComissao = 'RECEBIDO_LIQUIDO' | 'RECEBIDO_BRUTO' | 'PRODUZIDO';

/** Modelo de repasse do dentista (seção 25). VALOR_FIXO fica para a etapa 3 e a API ainda recusa. */
export type ModeloRemuneracao = 'NENHUM' | 'PERCENTUAL' | 'DIARIA' | 'MISTO' | 'VALOR_FIXO';

/** Como a comissão de um procedimento é calculada (etapa 3, seções 34 a 37). */
export type TipoCalculoComissao = 'PERCENTUAL' | 'VALOR_FIXO';

export type TipoDiaria = 'INTEIRA' | 'MEIA';
export type OrigemDiaria = 'AGENDA' | 'MANUAL';
export type SituacaoDiaria = 'ABERTA' | 'FECHADA' | 'PAGA';

/** Diária de atendimento (seção 26): uma por dentista por dia. */
export interface DiariaDentista {
  id: string;
  dentistaId: string;
  dentistaNome: string;
  data: string;
  tipo: TipoDiaria;
  valor: number;
  /** Se o valor é o padrão do dentista para o tipo. */
  valorPadrao: boolean;
  origem: OrigemDiaria;
  observacao: string | null;
  situacao: SituacaoDiaria;
  fechamentoId: string | null;
  criadoPorNome: string | null;
  criadoEm: string;
}

export interface ListaDiariasDTO {
  periodo: PeriodoRelatorio;
  diarias: DiariaDentista[];
  quantidade: number;
  total: number;
}

export interface SugestaoDiaria {
  dentistaId: string;
  dentistaNome: string;
  data: string;
  /** Agendamentos realizados no dia. */
  atendimentos: number;
  /** Diária inteira no valor padrão. */
  valor: number;
}

export interface ListaSugestoesDiariaDTO {
  periodo: PeriodoRelatorio;
  sugestoes: SugestaoDiaria[];
}

export interface LancarDiariaRequest {
  dentistaId: string;
  data: string;
  tipo: TipoDiaria;
  /** null: o padrão do dentista. Diferente do padrão, só proprietário ou sócio. */
  valor: number | null;
  observacao: string | null;
}

export interface LancarDiariasLoteRequest {
  dentistaId: string;
  datas: string[];
  tipo: TipoDiaria;
  /** Lançamento manual de vários dias: pendente no Backend (hoje o lote grava origem AGENDA e sem observação). */
  origem?: OrigemDiaria;
  observacao?: string | null;
}

export interface LancarDiariasLoteDTO {
  criadas: DiariaDentista[];
  /** Datas que já tinham diária. */
  ignoradas: string[];
}

export interface EditarDiariaRequest {
  tipo: TipoDiaria;
  valor: number | null;
  observacao: string | null;
}

export interface ApuracaoDentistaComissao {
  dentistaId: string;
  nome: string;
  ativo: boolean;
  percentualPadrao: number | null;
  /** Todos os itens do período, fechados ou não. */
  valorBase: number;
  comissaoGerada: number;
  /** Parte que já está em fechamento ativo (fechado ou pago). */
  jaFechada: number;
  /** O que falta fechar no período (só itens com comissão). */
  aFechar: number;
  itensAFechar: number;
  /** Itens do período sem percentual efetivo. */
  semPercentual: number;
  /** Ajustes ainda fora de fechamento, de qualquer período. */
  ajustesPendentes: number;
  /** Modelo efetivo (dentista sem modelo gravado: PERCENTUAL com percentual, senão NENHUM). */
  modeloRemuneracao: ModeloRemuneracao;
  valorDiaria: number | null;
  /** Valor fixo padrão por procedimento (seção 34); null quando não há. */
  valorFixoPadraoCentavos?: number | null;
  /** Diárias com data no período, fechadas ou não. */
  diarias: number;
  diariasJaFechadas: number;
  diariasAFechar: number;
  quantidadeDiariasAFechar: number;
  /** aFechar + diariasAFechar + ajustesPendentes. */
  totalAFechar: number;
}

export type TipoItemComissao = 'RECEBIMENTO' | 'RECEBIMENTO_LEGADO' | 'PROCEDIMENTO' | 'DIARIA';

export interface ItemComissao {
  /** Identificador estável (não exibir). */
  chave: string;
  tipo: TipoItemComissao;
  contaReceberId: string | null;
  recebimentoId: string | null;
  procedimentoId: string | null;
  pacienteId: string | null;
  pacienteNome: string | null;
  data: string;
  /** null nas diárias. */
  valorBase: number | null;
  percentual: number | null;
  /** Na diária, o próprio valor da diária. */
  valorComissao: number;
  /** null nas diárias. */
  baseCalculo: BaseComissao | null;
  /** Recebimento devolvido pelo Asaas depois de uma disputa de chargeback ganha. */
  disputaGanha: boolean;
  /** Só nas diárias. */
  diariaId?: string | null;
  tipoDiaria?: TipoDiaria | null;
  /** De onde veio o percentual (seção 32); nulo nas diárias e nos retratos anteriores à etapa 2. */
  origemPercentual?: OrigemPercentual | null;
  /** Seção 37: nulo nas diárias e nos itens sem comissão. No valor fixo, percentual vem nulo. */
  tipoCalculo?: TipoCalculoComissao | null;
  /** A parte do valor fixo deste item; nulo no percentual. */
  valorFixoCentavos?: number | null;
}

export type MotivoAjusteComissao = 'ESTORNO' | 'VALOR_ALTERADO' | 'EXCLUIDO' | 'PROCEDIMENTO_ALTERADO';

export interface AjusteComissao {
  chave: string;
  itemChave: string;
  /** Fechamento em que o item entrou. */
  fechamentoOrigemId: string;
  motivo: MotivoAjusteComissao;
  contaReceberId: string | null;
  recebimentoId: string | null;
  procedimentoId: string | null;
  pacienteId: string | null;
  pacienteNome: string | null;
  /** DIARIA quando o ajuste é de uma diária alterada ou excluída depois de fechada. */
  tipo?: TipoItemComissao | null;
  diariaId?: string | null;
  valorBaseAnterior: number;
  valorBaseAtual: number;
  percentual: number | null;
  /** Ajuste de item de valor fixo (seção 37). */
  valorFixoCentavos?: number | null;
  /** Negativo desconta, positivo acrescenta. */
  valor: number;
  criadoEm: string;
}

export interface RelatorioComissoesDTO {
  periodo: PeriodoRelatorio;
  base: BaseComissao;
  dentistas: ApuracaoDentistaComissao[];
  semDentista: { valorBase: number; itens: number };
  totais: {
    valorBase: number;
    comissaoGerada: number;
    jaFechada: number;
    aFechar: number;
    diarias: number;
    diariasJaFechadas: number;
    diariasAFechar: number;
    ajustesPendentes: number;
    totalAFechar: number;
  };
  /** Só com dentistaId: até 1000 itens a fechar (diárias abertas incluídas) do período, do mais antigo ao mais novo. */
  itens: ItemComissao[] | null;
  /** Só com dentistaId: todos os ajustes pendentes. */
  ajustes: AjusteComissao[] | null;
}

export type StatusFechamentoComissao = 'FECHADO' | 'PAGO' | 'CANCELADO';

export interface FechamentoComissaoDTO {
  id: string;
  dentistaId: string;
  dentistaNome: string;
  periodoInicio: string;
  periodoFim: string;
  base: BaseComissao;
  valorBase: number;
  valorComissaoBruta: number;
  /** Fechamentos antigos: 0. */
  valorDiarias: number;
  quantidadeDiarias: number;
  valorAjustes: number;
  /** valorComissaoBruta + valorDiarias + valorAjustes. */
  valorFinal: number;
  /** Conta também as diárias. */
  quantidadeItens: number;
  quantidadeAjustes: number;
  status: StatusFechamentoComissao;
  fechadoEm: string;
  fechadoPorNome: string | null;
  pagoEm: string | null;
  pagoPorNome: string | null;
  dataPagamento: string | null;
  contaPagarId: string | null;
  canceladoEm: string | null;
  canceladoPorNome: string | null;
  versao: number;
  /** null na listagem. */
  itens: ItemComissao[] | null;
  ajustes: AjusteComissao[] | null;
}

export interface ListaFechamentosComissaoDTO {
  itens: FechamentoComissaoDTO[];
  pagina: number;
  tamanho: number;
  total: number;
}

export interface CriarFechamentoComissaoRequest {
  dentistaId: string;
  de: string;
  ate: string;
}

export interface PagarFechamentoComissaoRequest {
  dataPagamento?: string;
  gerarContaPagar?: boolean;
}

export interface DentistaComissaoDTO {
  dentistaId: string;
  nome: string;
  ativo: boolean;
  percentualComissaoPadrao: number | null;
  /** Modelo efetivo. */
  modeloRemuneracao: ModeloRemuneracao;
  valorDiaria: number | null;
  /** Valor fixo padrão por procedimento (seção 34); null quando não há. */
  valorFixoPadraoCentavos?: number | null;
  /** Regras por especialidade ou procedimento (seção 31). */
  regras?: RegraComissao[];
}

// Etapa 2 da remuneração: regras por especialidade e por procedimento (contrato, seções 30 a 33)
export type OrigemPercentual = 'MANUAL' | 'PROCEDIMENTO' | 'ESPECIALIDADE' | 'PADRAO';
export type EscopoRegraComissao = 'ESPECIALIDADE' | 'PROCEDIMENTO';

export interface RegraComissao {
  escopo: EscopoRegraComissao;
  especialidade: EspecialidadeEnum | null;
  nomeProcedimento: NomeProcedimentoEnum | null;
  /** PERCENTUAL quando ausente. */
  tipoCalculo?: TipoCalculoComissao;
  /** Nulo nas regras de valor fixo. */
  percentual: number | null;
  /** Só nas regras de valor fixo (seção 35). */
  valorFixoCentavos?: number | null;
}

export interface RegrasDentistaDTO {
  dentistaId: string;
  nome: string;
  modeloRemuneracao: ModeloRemuneracao;
  percentualComissaoPadrao: number | null;
  valorFixoPadraoCentavos?: number | null;
  regras: RegraComissao[];
}

export interface CatalogoProcedimentosDTO {
  procedimentos: { nomeProcedimento: NomeProcedimentoEnum; nome: string; especialidade: EspecialidadeEnum }[];
  especialidades: EspecialidadeEnum[];
}

export interface SalvarRemuneracaoRequest {
  modeloRemuneracao: ModeloRemuneracao;
  percentualComissaoPadrao: number | null;
  valorDiaria: number | null;
  /** VALOR_FIXO: obrigatório; MISTO: opcional e excludente com o percentual (seção 34). */
  valorFixoPadraoCentavos: number | null;
}

export interface ConfiguracaoComissaoDTO {
  baseComissao: BaseComissao;
  /** Proprietário ou sócio. */
  podeEditar: boolean;
  /** Todos os dentistas da clínica, ativos primeiro, depois pelo nome. */
  dentistas: DentistaComissaoDTO[];
}

export interface ComissaoProcedimentoDTO {
  procedimentoId: string;
  dentistaId: string | null;
  dentistaNome: string | null;
  percentualComissaoAplicado: number | null;
  percentualPadraoDoDentista: number | null;
  /** Modelo efetivo do dentista do procedimento; null sem dentista. */
  modeloRemuneracao?: ModeloRemuneracao | null;
  especialidade?: EspecialidadeEnum | null;
  origemPercentual?: OrigemPercentual | null;
  /** O que as regras e o padrão dariam hoje, sem o ajuste manual. */
  percentualPelaRegra?: number | null;
  /** Seção 35: PERCENTUAL, VALOR_FIXO ou nulo sem comissão. */
  tipoCalculo?: TipoCalculoComissao | null;
  /** Retrato do valor fixo; só um entre este e percentualComissaoAplicado vem preenchido. */
  valorFixoComissaoCentavos?: number | null;
  valorFixoPadraoDoDentistaCentavos?: number | null;
  /** O valor fixo que as regras dariam hoje (ao lado de percentualPelaRegra; só um dos dois vem). */
  valorFixoPelaRegraCentavos?: number | null;
  /** O valor fixo supera o valor do procedimento (permitido, só para avisar). */
  valorFixoAcimaDoValor?: boolean | null;
}

/** Corpo do PUT /comissoes/procedimentos/{id}: só um dos dois; os dois nulos removem o ajuste manual. */
export interface AjusteComissaoProcedimentoRequest {
  percentualComissaoAplicado: number | null;
  valorFixoComissaoCentavos: number | null;
}

export interface FaturamentoDentistaBase {
  receitaBruta: number;
  taxas: number;
  receitaLiquida: number;
  recebimentos: number;
  pacientesPagantes: number;
  /** null sem pagantes. */
  ticketMedio: number | null;
  procedimentosConcluidos: number;
  valorProduzido: number;
}

export interface FaturamentoDentistaLinha extends FaturamentoDentistaBase {
  dentistaId: string;
  nome: string;
  ativo: boolean;
  /** Parte da receita líquida total; null quando o total é zero. */
  participacao: number | null;
  comissao: number;
  /** Diárias com data no período, fechadas ou não. */
  diarias: number;
  /** comissao + diarias. */
  remuneracaoTotal: number;
  /** Receita líquida menos a remuneração total. */
  margemAposComissao: number;
}

export interface RelatorioFaturamentoDentistasDTO {
  /** A clínica tem recebimentos de pacientes excluídos, que entram nos totais. */
  podeIncluirPacientesExcluidos?: boolean;
  periodo: PeriodoRelatorio;
  base: BaseComissao;
  dentistas: FaturamentoDentistaLinha[];
  /** Sempre presente (zerado quando não há). */
  semDentista: FaturamentoDentistaBase & { participacao: number | null };
  totais: FaturamentoDentistaBase & { comissao: number; diarias: number; remuneracaoTotal: number; margemAposComissao: number };
}

// ==========================================
// ORÇAMENTOS (docs/plano-orcamento-paciente.md, seção 3). Valores em centavos.
// ==========================================
export type StatusOrcamento =
  | 'RASCUNHO'
  | 'ENVIADO'
  | 'SUBSTITUIDO'
  | 'APROVANDO'
  | 'APROVADO'
  | 'APROVADO_PARCIAL'
  | 'DESFAZENDO'
  | 'RECUSADO';

/** VENCIDO não é gravado: o servidor calcula a partir do enviado e da validade. */
export type SituacaoOrcamento = StatusOrcamento | 'VENCIDO';

export type AcaoOrcamento =
  | 'EDITAR'
  | 'EXCLUIR'
  | 'ENVIAR'
  | 'ENVIAR_WHATSAPP'
  | 'NOVA_VERSAO'
  | 'DUPLICAR'
  | 'RECUSAR'
  | 'REABRIR'
  | 'APROVAR'
  | 'CONCLUIR_APROVACAO'
  | 'DESFAZER'
  | 'CONCLUIR_CORRECAO';

export type EventoOrcamento =
  | 'CRIADO'
  | 'ENVIADO'
  | 'WHATSAPP'
  | 'SUBSTITUIDO'
  | 'SUBSTITUICAO_DESFEITA'
  | 'APROVADO'
  | 'APROVACAO_DESFEITA'
  | 'RECUSADO'
  | 'REABERTO';

export interface HistoricoOrcamento {
  evento: EventoOrcamento;
  por: AutorOrcamento;
  descontoTipo: TipoDesconto | null;
  descontoValor: number | null;
  descontoPor: AutorOrcamento | null;
}

/** Dados do paciente e da clínica gravados no envio. */
export interface RetratoOrcamento {
  pacienteNome: string;
  clinicaNome: string;
  clinicaDocumento: string | null;
  clinicaTelefone: string | null;
  clinicaEmail: string | null;
  clinicaEndereco: Endereco | null;
}

/** Vencimento das condições aprovadas; parcela 0 é a entrada. */
export interface VencimentoOrcamento {
  parcela: number;
  parcelas: number;
  vencimento: string;
  formaPagamento: FormaPagamentoEnum;
  valorCentavos: number;
  divisao: { itemId: string; valorCentavos: number }[];
}

export type MotivoRecusaOrcamento =
  | 'PRECO'
  | 'PRAZO'
  | 'OUTRO_PROFISSIONAL'
  | 'DESISTENCIA'
  | 'CANCELADO_PELA_CLINICA'
  | 'OUTRO';

/** Corpo da prévia e da aprovação. `totalEsperadoCentavos` é obrigatório só para aprovar. */
export interface AprovarOrcamentoRequest {
  revisao: number;
  itensAprovados: string[];
  dataResposta: string;
  /** null quando o total do paciente é zero. */
  pagamento: PagamentoOrcamento | null;
  totalEsperadoCentavos?: number;
}

export interface PreviaAprovacao {
  totalCentavos: number;
  quantidadeContas: number;
  vencimentos: VencimentoOrcamento[];
}

export interface RecusarOrcamentoRequest {
  revisao: number;
  dataResposta: string;
  motivo: MotivoRecusaOrcamento | null;
  anotacao: string | null;
}

/** Procedimento de orçamento aprovado que a agenda pode escolher (sem valor). */
export interface ProcedimentoAprovado {
  id: string;
  nomeProcedimento: NomeProcedimentoEnum;
  dente: string | null;
  dentistaId: string | null;
  dentistaNome: string | null;
}

export type TipoDesconto = 'PERCENTUAL' | 'VALOR';

/** PERCENTUAL em centésimos de ponto (5% = 500); VALOR em centavos. */
export interface DescontoOrcamento {
  tipo: TipoDesconto;
  valor: number;
}

export interface AutorOrcamento {
  usuarioId: string;
  nome: string;
  em: string;
}

export interface PagamentoOrcamento {
  entradaCentavos: number | null;
  vencimentoEntrada: string | null;
  numeroParcelas: number | null;
  primeiroVencimento: string | null;
  formaPagamento: FormaPagamentoEnum | null;
}

export interface ItemOrcamentoRequest {
  id?: string;
  nomeProcedimento: NomeProcedimentoEnum;
  descricao: string | null;
  dente: string | null;
  faces: FaceDenteEnum[] | null;
  regiao: RegiaoEnum | null;
  dentistaId: string | null;
  convenioId: string | null;
  valorCentavos: number;
  procedimentoOrigemId: string | null;
}

export interface ItemOrcamento extends ItemOrcamentoRequest {
  id: string;
  descontoCentavos: number;
  liquidoCentavos: number;
  /** Retrato gravado no envio; nulos no rascunho. */
  procedimentoRotulo: string | null;
  dentistaNome: string | null;
  dentistaCro: string | null;
  convenioNome: string | null;
  /** Preenchidos na aprovação. */
  aprovado: boolean | null;
  procedimentoId: string | null;
}

export interface RascunhoOrcamentoRequest {
  pacienteId: string;
  revisao?: number;
  itens: ItemOrcamentoRequest[];
  desconto: DescontoOrcamento | null;
  pagamento: PagamentoOrcamento | null;
  validade: string | null;
  previsaoInicio: string | null;
  previsaoTermino: string | null;
  observacoes: string | null;
  /** Se o CPF ou CNPJ do estabelecimento sai no PDF. Congela no envio. */
  exibirDocumentoClinica: boolean;
}

export interface Orcamento {
  id: string;
  pacienteId: string;
  numero: number;
  versao: number;
  revisao: number;
  status: StatusOrcamento;
  situacao: SituacaoOrcamento;
  itens: ItemOrcamento[];
  desconto: DescontoOrcamento | null;
  descontoPor: AutorOrcamento | null;
  subtotalCentavos: number;
  descontoCentavos: number;
  totalCentavos: number;
  totalConvenioCentavos: number;
  pagamento: PagamentoOrcamento | null;
  pagamentoAprovado: PagamentoOrcamento | null;
  vencimentos: VencimentoOrcamento[] | null;
  retrato: RetratoOrcamento | null;
  historico: HistoricoOrcamento[];
  validade: string;
  previsaoInicio: string | null;
  previsaoTermino: string | null;
  observacoes: string | null;
  /** Se o CPF ou CNPJ do estabelecimento sai no PDF. Congela no envio. */
  exibirDocumentoClinica: boolean;
  enviadoEm: string | null;
  origemId: string | null;
  sucessorId: string | null;
  resposta: { data: string; motivo: MotivoRecusaOrcamento | null; anotacao: string | null; por: AutorOrcamento | null } | null;
  acoes: AcaoOrcamento[];
  createdAt: string;
  updatedAt: string;
}

export interface OrcamentoResumo {
  id: string;
  numero: number;
  versao: number;
  status: StatusOrcamento;
  situacao: SituacaoOrcamento;
  quantidadeItens: number;
  totalCentavos: number;
  totalConvenioCentavos: number;
  validade: string;
  createdAt: string;
  enviadoEm: string | null;
  sucessorId: string | null;
}

/** Um procedimento "Orçado" que ainda pode entrar em um orçamento. */
export interface ProcedimentoDisponivelOrcamento {
  id: string;
  nomeProcedimento: NomeProcedimentoEnum;
  descricao: string | null;
  dente: string | null;
  faces: FaceDenteEnum[] | null;
  regiao: RegiaoEnum | null;
  dentistaId: string | null;
  convenioId: string | null;
  valorCentavos: number | null;
  formaPagamento: FormaPagamentoEnum | null;
}

export interface ConfiguracaoOrcamento {
  validadeDias: number | null;
  observacaoPadrao: string | null;
}

// ===== Evolução clínica (docs/contrato-evolucao-clinica.md) =====
// Datas e horas em horário de São Paulo, sem fuso (ex.: '2026-12-26T14:30:00'). Não enviar 'Z' nem deslocamento.
export type TipoEvolucao = 'ATENDIMENTO' | 'FALTA' | 'INTERCORRENCIA';

export type SituacaoConsultaEvolucao = 'EXISTE' | 'CANCELADA' | 'FALTOU' | 'REMOVIDA';

/** `codigo` dos 409 da evolução e das travas na agenda. */
export type CodigoConflitoEvolucao =
  | 'REGISTRO_DESATUALIZADO'
  | 'ENVIO_JA_USADO'
  | 'REGISTRO_EXCLUIDO'
  | 'CONSULTA_COM_EVOLUCAO';

/** Campos do formulário que recebem mensagem de erro. */
export type CampoRegistroEvolucao = 'tipo' | 'atendidoEm' | 'agendamentoId' | 'procedimentoIds' | 'texto';

export interface AutorEvolucao {
  userId: string;
  nome: string;
}

export interface ProfissionalEvolucao {
  dentistaId: string;
  nome: string;
  cro: string;
}

/** Cópia da consulta guardada no registro. */
export interface ConsultaEvolucao {
  id: string;
  inicio: string;
  fim: string | null;
  tipo: TipoAgendamentoEnum | null;
}

/** Cópia do procedimento guardada no registro. */
export interface ProcedimentoEvolucao {
  id: string;
  nome: NomeProcedimentoEnum;
  dente: string | null;
  faces: FaceDenteEnum[] | null;
  regiao: RegiaoEnum | null;
}

export interface RegistroEvolucao {
  id: string;
  pacienteId: string;
  tipo: TipoEvolucao;
  atendidoEm: string;
  registradoEm: string;
  /** Nulo enquanto não houver edição. */
  editadoEm: string | null;
  /** Começa em 0 e sobe a cada edição: é a `versaoVista` do próximo pedido de editar ou excluir. */
  versao: number;
  texto: string;
  autor: AutorEvolucao;
  dentista: ProfissionalEvolucao;
  consulta: ConsultaEvolucao | null;
  consultaSituacaoAtual: SituacaoConsultaEvolucao | null;
  procedimentos: ProcedimentoEvolucao[];
  /** Decididos pelo servidor: não recalcular na tela. */
  podeEditar: boolean;
  podeExcluir: boolean;
}

export interface PaginaEvolucoes {
  itens: RegistroEvolucao[];
  pagina: number;
  tamanho: number;
  totalItens: number;
  totalPaginas: number;
}

export interface ProcedimentoDisponivelEvolucao extends ProcedimentoEvolucao {
  status: StatusProcedimentoEnum;
}

export interface ConsultaDisponivelEvolucao extends ConsultaEvolucao {
  status: StatusAgendamentoEnum;
  /** Dentista da consulta na agenda; nulo sem cadastro. */
  dentistaNome: string | null;
  temEvolucao: boolean;
}

export interface ContextoEvolucao {
  podeRegistrar: boolean;
  /** Por que não pode registrar; nulo quando pode. */
  motivo: string | null;
  profissional: ProfissionalEvolucao | null;
  procedimentos: ProcedimentoDisponivelEvolucao[];
  consultasSemEvolucao: ConsultaDisponivelEvolucao[];
  /** A consulta pedida em `agendamentoId`; nula sem o parâmetro. */
  consulta: ConsultaDisponivelEvolucao | null;
}

export interface DocumentoEvolucao {
  paciente: {
    id: string;
    nome: string;
    dataNascimento: string | null;
    numeroProntuario: string | null;
  };
  de: string | null;
  ate: string | null;
  emitidoEm: string;
  registros: RegistroEvolucao[];
}

export interface RegistrarEvolucaoRequest {
  /** Gerada ao abrir o formulário e repetida nas novas tentativas do mesmo envio. */
  chaveEnvio: string;
  pacienteId: string;
  tipo: TipoEvolucao;
  atendidoEm: string;
  agendamentoId: string | null;
  procedimentoIds: string[];
  texto: string;
}

/** Substituição completa: o que não vier deixa de existir no registro. O paciente não muda. */
export interface EditarEvolucaoRequest extends Omit<RegistrarEvolucaoRequest, 'chaveEnvio' | 'pacienteId'> {
  versaoVista: number;
}
