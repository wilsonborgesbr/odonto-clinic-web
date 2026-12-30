import { PaginaLegal } from '../components/PaginaLegal';
import type { SecaoLegal } from '../components/PaginaLegal';

const EMAIL = 'suporte@bokka.com.br';

const SECOES: SecaoLegal[] = [
  {
    titulo: 'O serviço',
    paragrafos: [
      'O Bokka é um sistema online (SaaS) de gestão para clínicas e consultórios odontológicos. Ele reúne agenda, cadastro de pacientes, prontuário e odontograma, financeiro, estoque e relatórios, além de integrações opcionais, como a sincronização com o Google Calendar.',
      'Ao criar uma conta ou usar o sistema, você declara que leu e concorda com estes Termos e com a Política de Privacidade.',
    ],
  },
  {
    titulo: 'Cadastro e responsabilidade da conta',
    paragrafos: [
      'O Bokka funciona no modelo de conta mãe: o assinante (o dono da clínica ou o profissional autônomo) é o titular da conta e quem cadastra dentistas, funcionários e demais usuários.',
      'O assinante é responsável por todos os dados cadastrados na conta, por definir as permissões de cada usuário e por todas as atividades feitas com os acessos que criou. Também é responsável por obter, quando necessário, as autorizações dos pacientes para o tratamento de seus dados.',
      'O proprietário e os sócios da clínica podem excluir definitivamente a ficha de um paciente. A exclusão é irreversível e apaga o prontuário, as consultas e o histórico financeiro do paciente. Os valores já recebidos permanecem somente em totais diários, e as comissões já fechadas mantêm o valor, em ambos os casos sem a identificação do paciente. Esses totais não substituem os comprovantes fiscais. Cabe ao assinante observar, antes de excluir, os prazos legais de guarda, inclusive o de 20 anos previsto na Lei nº 13.787/2018 para o prontuário, e as obrigações fiscais, bem como conservar as cópias de que precisar.',
    ],
  },
  {
    titulo: 'Assinatura e pagamento',
    paragrafos: [
      'O acesso ao sistema pode depender de uma assinatura, com condições, planos e formas de pagamento informados no momento da contratação. A cobrança é recorrente, conforme o plano escolhido, até que a assinatura seja cancelada.',
      'Os pagamentos da assinatura são processados pelo Asaas, instituição de pagamento parceira. Os dados do cartão são informados diretamente na página do Asaas e não ficam armazenados no Bokka. O Asaas administra os dados de pagamento por conta própria e responde pelo tratamento que realiza.',
      'O Bokka pode alterar preços e planos, avisando os assinantes com antecedência razoável. A falta de pagamento pode levar à suspensão do acesso, sem apagar os dados imediatamente.',
    ],
  },
  {
    titulo: 'Cobrança de pacientes pelo Asaas',
    paragrafos: [
      'A clínica pode conectar a própria conta Asaas ao Bokka para emitir cobranças aos seus pacientes. A relação da clínica com o Asaas, incluindo tarifas, prazos de crédito e eventuais disputas, é regida pelo contrato entre a clínica e o Asaas.',
      'Ao usar a integração, a clínica autoriza o envio ao Asaas dos dados do pagador necessários à cobrança e é responsável por informar ao paciente esse tratamento. Dados de prontuário e odontograma nunca são enviados ao Asaas.',
      'Recebidos esses dados, o Asaas os administra por conta própria, como instituição de pagamento, e responde pelo tratamento que realiza, conforme a legislação do setor e a política de privacidade dele.',
    ],
  },
  {
    titulo: 'Emissão de notas fiscais pelo Asaas',
    paragrafos: [
      'A clínica pode utilizar a própria conta Asaas conectada ao Bokka para emitir notas fiscais de serviço (NFS-e) referentes aos valores recebidos de seus pacientes. A habilitação fiscal junto ao município, o envio e a manutenção do certificado digital ou das credenciais da prefeitura no painel do Asaas, bem como as tarifas cobradas por nota emitida, são regidos diretamente entre a clínica e o Asaas.',
      'A clínica é a única responsável pela exatidão das informações fiscais configuradas e enviadas, incluindo regime tributário, código de serviço municipal, alíquotas de impostos, retenção de ISS, dados do tomador e eventual cancelamento da nota, inclusive em caso de estorno ou contestação de pagamento. O Bokka atua apenas como ferramenta de envio das informações configuradas pela clínica e não presta assessoria contábil ou tributária, nem responde por recusas, atrasos ou indisponibilidade dos sistemas das prefeituras ou do Asaas.',
      'Ao emitir uma nota fiscal, a clínica autoriza o envio ao Asaas e à prefeitura competente dos dados do paciente ou do responsável financeiro necessários ao documento fiscal e compromete-se a não inserir dados clínicos na descrição do serviço. Dados de prontuário e odontograma nunca são enviados ao Asaas nem à prefeitura.',
    ],
  },
  {
    titulo: 'Responsabilidades do usuário',
    itens: [
      'Usar o sistema apenas para fins lícitos e de acordo com a legislação aplicável, inclusive as normas da área da saúde.',
      'Manter suas credenciais em sigilo e avisar o Bokka em caso de suspeita de acesso indevido.',
      'Inserir informações verdadeiras, completas e atualizadas.',
      'Não tentar violar a segurança do sistema, acessar dados de outras clínicas, copiar ou revender o serviço.',
      'Cumprir o dever de sigilo profissional sobre as informações dos pacientes.',
    ],
  },
  {
    titulo: 'Disponibilidade e suporte',
    paragrafos: [
      'Trabalhamos para manter o sistema disponível e seguro, mas podem ocorrer paradas para manutenção ou falhas fora do nosso controle. O suporte é prestado pelo e-mail de contato abaixo.',
    ],
  },
  {
    titulo: 'Limitação de responsabilidade',
    paragrafos: [
      'O Bokka é uma ferramenta de apoio à gestão e não substitui o julgamento clínico nem as obrigações profissionais e legais da clínica. As decisões clínicas, o preenchimento do prontuário e o atendimento aos pacientes são de responsabilidade exclusiva dos profissionais.',
      'Na máxima extensão permitida pela lei, o Bokka não responde por danos indiretos, lucros cessantes ou perdas decorrentes de uso indevido do sistema, de dados incorretos inseridos pelo usuário, de dados excluídos pelo próprio assinante ou por usuário autorizado por ele, de indisponibilidade de serviços de terceiros (como o Google e o Asaas) ou de eventos fora de seu controle razoável.',
    ],
  },
  {
    titulo: 'Cancelamento e rescisão',
    paragrafos: [
      'O assinante pode cancelar a assinatura a qualquer momento, com efeito ao fim do período já pago. O Bokka pode suspender ou encerrar contas que violem estes Termos ou a lei, em caso de fraude ou de uso que ponha o serviço ou outros usuários em risco.',
      'Após o encerramento, o assinante pode solicitar o acesso aos dados da conta pelo e-mail de contato do suporte. O pedido será atendido nos termos da legislação aplicável. Os dados que a clínica não tiver excluído serão tratados conforme a Política de Privacidade, respeitados os prazos de guarda exigidos por lei.',
    ],
  },
  {
    titulo: 'Alterações destes Termos',
    paragrafos: [
      'Podemos atualizar estes Termos. Mudanças relevantes serão comunicadas no sistema ou por e-mail, e o uso continuado após a mudança indica concordância com a nova versão.',
    ],
  },
  {
    titulo: 'Lei aplicável e foro',
    paragrafos: [
      'Estes Termos são regidos pelas leis do Brasil. Eventuais disputas serão resolvidas no foro da comarca do domicílio do consumidor, quando aplicável o Código de Defesa do Consumidor, ou no foro eleito entre as partes nos demais casos.',
    ],
  },
  {
    titulo: 'Contato',
    paragrafos: [
      <>
        Dúvidas sobre estes Termos ou sobre o serviço:{' '}
        <a href={`mailto:${EMAIL}`} className="font-semibold text-bokka-primary-text hover:text-bokka-primary-text-hover">
          {EMAIL}
        </a>
        .
      </>,
    ],
  },
];

export const Termos = () => (
  <PaginaLegal
    titulo="Termos de Serviço"
    atualizacao="Última atualização: 31 de dezembro de 2026"
    introducao="Estes Termos regulam o uso do Bokka, sistema de gestão para clínicas e consultórios odontológicos."
    secoes={SECOES}
    outra={{ para: '/privacidade', rotulo: 'Política de Privacidade' }}
  />
);
