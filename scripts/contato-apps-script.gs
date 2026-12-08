/**
 * Formulário de contato do portfólio (Google Apps Script).
 *
 * Roda na conta Google de quem publica: manda a mensagem para essa conta e uma
 * confirmação para quem escreveu. Publicar em script.google.com como
 * "App da Web", executando como "Eu", com acesso de "Qualquer pessoa".
 */

const SITE_URL = 'https://gianse.github.io';
const NOME = 'Gian Pedro Rodrigues';

// Limites contra abuso (o endereço do script é público)
const MAX_POR_DIA = 40;           // mensagens aceitas por dia
const MAX_CONFIRMACOES_POR_EMAIL = 1; // por dia, para o mesmo endereço

const TEXTOS = {
  pt: {
    assunto: 'Recebi sua mensagem',
    corpo: 'Olá!\n\nRecebi a mensagem que você enviou pelo meu portfólio e vou responder em breve.\n\n' +
      'Se não foi você, pode ignorar este e-mail.\n\n' + NOME + '\n' + SITE_URL,
  },
  en: {
    assunto: 'I got your message',
    corpo: 'Hi!\n\nI received the message you sent through my portfolio and will reply soon.\n\n' +
      "If it wasn't you, just ignore this email.\n\n" + NOME + '\n' + SITE_URL,
  },
};

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.trap) return responder({ success: true }); // robô: finge que deu certo

    const email = limpar(d.email, 120).toLowerCase();
    const nome = limpar(d.name, 80) || email;
    const mensagem = String(d.message || '').trim().slice(0, 1500);
    if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email) || !mensagem) {
      return responder({ success: false, error: 'dados inválidos' });
    }
    if (!contar('total', MAX_POR_DIA)) return responder({ success: false, error: 'limite diário' });

    MailApp.sendEmail({
      to: Session.getEffectiveUser().getEmail(),
      replyTo: email,
      name: 'Portfólio',
      subject: 'Contato pelo portfólio: ' + nome,
      body: 'Nome: ' + nome + '\nE-mail: ' + email + '\n\n' + mensagem,
    });

    // A confirmação tem texto fixo: nada do que foi digitado é repassado a terceiros.
    // Se ela falhar, a mensagem já chegou, então o envio continua valendo.
    if (contar('para:' + email, MAX_CONFIRMACOES_POR_EMAIL)) {
      try {
        const t = TEXTOS[d.lang === 'en' ? 'en' : 'pt'];
        MailApp.sendEmail({ to: email, name: NOME, subject: t.assunto, body: t.corpo });
      } catch (erro) {
        console.error('confirmação não enviada', erro);
      }
    }
    return responder({ success: true });
  } catch (erro) {
    console.error(erro);
    return responder({ success: false, error: 'falha no envio' });
  }
}

/** Rode uma vez pelo editor para autorizar: manda os dois e-mails para você. */
function testar() {
  const eu = Session.getEffectiveUser().getEmail();
  const r = doPost({
    postData: { contents: JSON.stringify({ name: 'Teste', email: eu, message: 'Teste do script.' }) },
  });
  console.log(r.getContent());
}

function limpar(valor, max) {
  return String(valor || '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);
}

/** Soma 1 no contador do dia; devolve false se o limite já foi atingido. */
function contar(chave, limite) {
  const trava = LockService.getScriptLock();
  trava.waitLock(10000);
  try {
    const props = PropertiesService.getScriptProperties();
    const hoje = Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'yyyy-MM-dd');
    if (props.getProperty('dia') !== hoje) {
      props.deleteAllProperties();
      props.setProperty('dia', hoje);
    }
    const usado = Number(props.getProperty(chave) || 0);
    if (usado >= limite) return false;
    props.setProperty(chave, String(usado + 1));
    return true;
  } finally {
    trava.releaseLock();
  }
}

function responder(corpo) {
  return ContentService.createTextOutput(JSON.stringify(corpo)).setMimeType(ContentService.MimeType.JSON);
}
