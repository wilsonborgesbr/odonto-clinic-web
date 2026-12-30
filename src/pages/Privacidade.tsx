import { PaginaLegal } from '../components/PaginaLegal';
import type { SecaoLegal } from '../components/PaginaLegal';

const EMAIL = 'suporte@bokka.com.br';

const Email = () => (
  <a href={`mailto:${EMAIL}`} className="font-semibold text-bokka-primary-text hover:text-bokka-primary-text-hover">
    {EMAIL}
  </a>
);

const SECOES: SecaoLegal[] = [
  {
    titulo: 'Quem é o controlador dos dados',
    paragrafos: [
      'O controlador dos dados é o Bokka, sistema de gestão para clínicas e consultórios odontológicos oferecido como serviço online (SaaS). Em relação aos dados da conta e do uso do sistema, o Bokka atua como controlador.',
      'Em relação aos dados dos pacientes que cada clínica cadastra, a própria clínica (o assinante) é a controladora e o Bokka atua como operador, tratando os dados apenas para prestar o serviço contratado.',
    ],
  },
  {
    titulo: 'Quais dados coletamos',
    paragrafos: ['Os dados tratados dependem do que a clínica cadastra e usa no sistema:'],
    itens: [
      'Clínicas, dentistas e funcionários: nome, e-mail, telefone, cargo, registro profissional, permissões de acesso e dados de login (a senha é guardada de forma criptografada).',
      'Pacientes: identificação (nome, documento de identificação, data de nascimento), contato, endereço e convênio.',
      'Dados de saúde: prontuário odontológico, odontograma, procedimentos e observações clínicas.',
      'Agendamentos: datas, horários, dentista responsável e status das consultas.',
      'Foto de perfil, quando o usuário decide incluí-la, e fotos de cadastro de pacientes, dentistas e funcionários, quando a clínica as inclui.',
      'Dados financeiros: valores, formas de pagamento, contas a receber e a pagar, e movimentação de caixa.',
      'Dados de cobrança: quando a clínica emite cobranças aos pacientes pelo sistema, nome, CPF ou CNPJ, e-mail, celular e endereço do pagador, além do valor, do vencimento e da situação do pagamento.',
      'Dados fiscais: quando a clínica emite nota fiscal de serviço pelo sistema, nome, CPF e endereço do paciente ou do responsável financeiro, além do valor, da descrição do serviço e da situação da nota.',
      'Dados da assinatura: nome, CPF ou CNPJ, e-mail e telefone de quem contrata o Bokka, usados para a cobrança do plano.',
      'Dados técnicos, como o endereço IP usado no login, utilizados para limitar tentativas de acesso e proteger as contas.',
    ],
  },
  {
    titulo: 'Para que usamos os dados',
    itens: [
      'Operar o sistema e permitir o login e o controle de permissões.',
      'Organizar a agenda e os agendamentos da clínica.',
      'Manter o prontuário e o odontograma dos pacientes.',
      'Controlar o faturamento, o financeiro e o estoque.',
      'Cobrar a assinatura do Bokka e, quando a clínica utilizar a integração, emitir cobranças aos seus pacientes.',
      'Emitir, quando a clínica utilizar a integração, as notas fiscais de serviço dos valores recebidos.',
      'Enviar e-mails do próprio sistema, como confirmação de cadastro e recuperação de senha.',
      'Garantir a segurança, prevenir fraudes e cumprir obrigações legais.',
    ],
  },
  {
    titulo: 'Base legal (LGPD)',
    paragrafos: ['O tratamento é feito conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018), com base em:'],
    itens: [
      'Execução de contrato: para prestar o serviço contratado pela clínica.',
      'Consentimento: quando aplicável, por exemplo ao conectar a integração opcional com o Google Calendar.',
      'Cumprimento de obrigação legal ou regulatória: para dados de saúde e registros que a legislação exige que a clínica mantenha, enquanto ela os conservar no sistema, e para a emissão da nota fiscal de serviço, exigida pela legislação tributária, quando a clínica utilizar essa função.',
      'Tutela da saúde, em procedimentos realizados por profissionais de saúde: para o prontuário e os dados clínicos dos pacientes.',
    ],
  },
  {
    titulo: 'Compartilhamento de dados',
    paragrafos: [
      'Não vendemos dados pessoais. Os dados só são compartilhados nas situações abaixo:',
    ],
    itens: [
      'Com prestadores de serviço necessários ao funcionamento do sistema (hospedagem, banco de dados e envio de e-mails), que seguem as mesmas exigências de proteção.',
      'Com o Asaas, instituição de pagamento que processa a cobrança da assinatura do Bokka. Ele recebe os dados de quem contrata o plano, e os dados do cartão são informados diretamente na página do Asaas, sem passar pelo Bokka.',
      'Com o Asaas, também, quando a clínica conecta a própria conta Asaas para cobrar seus pacientes. Nesse caso, por instrução da clínica, são enviados o nome, o CPF ou CNPJ, o e-mail, o celular e o endereço do pagador, com o valor e a descrição da cobrança. Dados de prontuário e odontograma nunca são enviados ao Asaas.',
      'Com o Asaas e com a prefeitura do município da clínica, quando a clínica emite nota fiscal de serviço pelo Bokka. Nesse caso, por instrução da clínica e para cumprir a obrigação legal de emitir a nota, são enviados o nome, o CPF e o endereço do paciente ou do responsável financeiro, com o valor e a descrição do serviço. A descrição da nota não pode conter dados clínicos, e dados de prontuário e odontograma nunca são enviados ao Asaas nem à prefeitura.',
      'Em todos esses casos, o Asaas administra por conta própria os dados que recebe e responde pelo tratamento que realiza, conforme a legislação aplicável e a política de privacidade dele. A prefeitura recebe os dados da nota fiscal por força da legislação tributária.',
      'Com autoridades, quando houver obrigação legal ou ordem judicial.',
      'Com o Google, somente se o usuário autorizar a integração com o Google Calendar. Nesse caso, são enviados os dados do compromisso: nome do paciente, procedimento agendado, dentista, data, horário e o endereço da ficha no Bokka, que exige login. O conteúdo da ficha, o odontograma e os dados financeiros não são enviados ao Google.',
      'Com os serviços públicos de consulta de CEP ViaCEP e, se ele estiver indisponível, BrasilAPI, quando o CEP é digitado no cadastro de pacientes, profissionais, funcionários e convênios ou nos dados da clínica, para preencher o endereço. Apenas o CEP é enviado, sem nenhum outro dado pessoal. Esses serviços recebem o endereço IP de quem faz a consulta, como ocorre em qualquer acesso à internet.',
    ],
  },
  {
    titulo: 'Integração com o Google Calendar',
    paragrafos: [
      'A integração é opcional e só é ativada quando o próprio usuário a conecta, na tela de configurações, autorizando o acesso à sua conta Google. O usuário pode desconectá-la a qualquer momento no Bokka ou nas configurações de segurança da sua conta Google, e isso revoga o acesso.',
      'O uso e a transferência, para qualquer outro aplicativo, das informações recebidas das APIs do Google seguirão a Política de Dados de Usuário dos Serviços de API do Google, incluindo os requisitos de Uso Limitado. Os dados do Google Calendar são usados somente para sincronizar a agenda dentro do Bokka, não são usados para publicidade e não são vendidos nem transferidos a terceiros.',
    ],
  },
  {
    titulo: 'Por quanto tempo guardamos os dados',
    paragrafos: [
      'Os dados ficam armazenados enquanto a conta da clínica estiver ativa ou até que a própria clínica os exclua. O proprietário e os sócios da clínica podem excluir definitivamente a ficha de um paciente, com o prontuário, as consultas e o histórico financeiro dele.',
      'A Lei nº 13.787/2018 prevê a guarda do prontuário por, no mínimo, 20 anos a partir do último registro. A clínica, como controladora, é responsável por observar esse prazo. O sistema informa o prazo antes da exclusão.',
      'A exclusão da ficha não alcança o que está fora do Bokka: as notas fiscais emitidas, que permanecem na prefeitura e no Asaas, os dados de pagamento administrados pelo Asaas, os arquivos hospedados em outros serviços, os eventos de uma agenda do Google cuja conexão tenha sido desfeita e os documentos já baixados ou impressos. Cópias de segurança podem conter os dados até serem substituídas.',
      'Após a exclusão, o Bokka mantém um registro da operação (códigos da ficha e do prontuário, data, usuário que a solicitou e dados técnicos, sem nome nem CPF), a soma diária dos valores recebidos de pacientes excluídos, com a quantidade de recebimentos, separada por dentista, forma de pagamento e origem do registro (Asaas ou lançamento manual), e os valores das comissões já fechadas com os dentistas. A soma e as comissões são conservadas para os controles financeiros e fiscais da clínica, sem a identificação do paciente. Quando todos os recebimentos de uma dessas somas forem de um único paciente, ela corresponderá ao valor recebido dele, e quem dispuser de outros documentos, como extratos ou notas fiscais, poderá relacioná-la ao paciente.',
      'Após o encerramento da conta, o assinante pode solicitar, pelo e-mail de contato, a exclusão ou a anonimização dos dados que não precisem ser mantidos por obrigação legal.',
      'Quando o usuário deixa de ter acesso a todas as clínicas, a foto de perfil é excluída após 30 dias. As fotos de cadastro incluídas pela clínica seguem o prazo dos demais dados dela, e a foto do paciente é excluída com a ficha dele. Cópias de segurança podem conter a foto até serem substituídas.',
    ],
  },
  {
    titulo: 'Seus direitos como titular',
    paragrafos: ['Conforme a LGPD, o titular pode solicitar:'],
    itens: [
      'Confirmação de que tratamos seus dados e acesso a eles.',
      'Correção de dados incompletos, inexatos ou desatualizados.',
      'Anonimização, bloqueio ou exclusão de dados desnecessários ou tratados em desacordo com a lei.',
      'Portabilidade dos dados a outro fornecedor de serviço ou produto, mediante requisição expressa, nos termos da regulamentação da autoridade nacional.',
      'Informações sobre com quem os dados são compartilhados.',
      'Revogação do consentimento, quando o tratamento se basear nele.',
    ],
  },
  {
    titulo: 'Como exercer os direitos',
    paragrafos: [
      'O usuário pode excluir a própria conta na tela de perfil, exceto o proprietário de clínica ativa. Quando essa opção não estiver disponível, e para os demais pedidos, o atendimento é feito mediante solicitação formal ao e-mail de contato. Cada pedido é analisado e respondido conforme a LGPD, e poderemos pedir a confirmação da identidade do solicitante.',
      'Quando os dados forem de pacientes de uma clínica, a controladora é a clínica, e o pedido deve ser feito a ela. O Bokka, como operador, auxilia a clínica no atendimento. A clínica pode excluir a ficha do paciente diretamente no sistema.',
    ],
  },
  {
    titulo: 'Segurança',
    paragrafos: [
      'Adotamos medidas técnicas e organizacionais para proteger os dados, como comunicação criptografada (HTTPS), senhas armazenadas de forma criptografada e controle de acesso por permissões. Nenhum sistema é totalmente imune a falhas, e em caso de incidente relevante os envolvidos serão avisados conforme a lei.',
    ],
  },
  {
    titulo: 'Contato',
    paragrafos: [
      <>
        Para exercer seus direitos ou tirar dúvidas sobre esta política, escreva para <Email />.
      </>,
      'Esta política pode ser atualizada. Mudanças relevantes serão indicadas na data de atualização no topo desta página.',
    ],
  },
];

export const Privacidade = () => (
  <PaginaLegal
    titulo="Política de Privacidade"
    atualizacao="Última atualização: 31 de dezembro de 2026"
    introducao="Esta política explica como o Bokka trata os dados pessoais de quem usa o sistema, em linguagem simples e de acordo com a LGPD."
    secoes={SECOES}
    outra={{ para: '/termos', rotulo: 'Termos de Serviço' }}
  />
);
