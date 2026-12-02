/* Shared lead capture for Advanx local-service LPs. */
(function () {
  'use strict';

  var ENDPOINT = 'https://wa.advanx.com.br/lead';
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'gbraid', 'wbraid', 'fbclid', 'ttclid', 'msclkid', 'li_fat_id'];

  // Contrato do lead: mesmo texto em assets/advanx-lead-form.js e no Worker /lead (advanx-whatsapp-router).
  var LEAD_DDDS = '11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99'.split(' ');
  var LEAD_EMAIL_RE = /^[^\s@.]+(?:\.[^\s@.]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;
  var LEAD_INSTAGRAM_RE = /^[a-z0-9._]{1,30}$/i;
  var LEAD_SEM_INSTAGRAM_RE = /^(?:-+|\.+|n[aã]o(?: (?:tenho|uso|possuo))?(?: instagram)?|nenhum|sem(?: instagram)?|n\/a)$/i; // "não tenho", "-": Instagram opcional (Rafael, 02/12)
  function leadPhone(value) {
    var d = String(value || '').replace(/\D/g, '');
    if (d.length === 13 && d.slice(0, 2) === '55') d = d.slice(2);
    return d.length === 11 && LEAD_DDDS.indexOf(d.slice(0, 2)) >= 0 && d.charAt(2) === '9' ? d : '';
  }
  function leadInstagram(value) {
    var v = String(value || '').trim();
    if (LEAD_SEM_INSTAGRAM_RE.test(v)) return '';
    return v.replace(/^(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\//i, '').replace(/[/?#].*$/, '').replace(/^@+/, '');
  }
  function leadErrors(lead) {
    var e = {};
    if (String(lead.nome || '').trim().length < 3) e.nome = 'Informe seu nome completo.';
    if (!leadPhone(lead.telefone)) e.telefone = 'Informe um celular com DDD, como (71) 99999-9999.';
    if (!LEAD_EMAIL_RE.test(String(lead.email || '').trim())) e.email = 'Informe um e-mail válido, como nome@empresa.com.br.';
    var ig = leadInstagram(lead.instagram);
    // Instagram opcional (Rafael, 02/12): vazio passa, preenchido precisa ser perfil válido.
    var igTexto = String(lead.instagram || '').trim();
    if (igTexto && !LEAD_SEM_INSTAGRAM_RE.test(igTexto) && !LEAD_INSTAGRAM_RE.test(ig)) e.instagram = 'Informe seu perfil do Instagram, como @seuperfil, ou deixe em branco.';
    if (!String(lead.faturamento || '').trim()) e.faturamento = 'Selecione uma faixa de faturamento.';
    return e;
  }

  function compact(value) {
    return String(value || '').trim().replace(/\s+/g, ' ');
  }

  function formatPhone(value) {
    var digits = String(value || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
    if (digits.length <= 2) return digits;
    if (digits.length <= 7) return '(' + digits.slice(0, 2) + ') ' + digits.slice(2);
    if (digits.length <= 11) return '(' + digits.slice(0, 2) + ') ' + digits.slice(2, digits.length - 4) + '-' + digits.slice(-4);
    return '(' + digits.slice(0, 2) + ') ' + digits.slice(2, 7) + '-' + digits.slice(7, 11);
  }

  function submissionId() {
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 3 | 8)).toString(16);
    });
  }

  function attribution() {
    var query = new URLSearchParams(window.location.search);
    var values = {};
    UTM_KEYS.forEach(function (key) {
      var value = compact(query.get(key));
      if (value) values[key] = value.slice(0, 300);
    });
    return values;
  }

  function setStatus(node, message, error) {
    node.textContent = message;
    node.hidden = !message;
    node.classList.toggle('is-error', Boolean(error));
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-advanx-lead-form]').forEach(function (form) {
      var phone = form.querySelector('[name="telefone"]');
      var status = form.querySelector('[data-form-status]');
      var submit = form.querySelector('[type="submit"]');
      var source = form.getAttribute('data-source');

      if (phone) {
        phone.addEventListener('input', function () {
          phone.value = formatPhone(phone.value);
        });
      }

      // A máscara reescreve o telefone e anula o minlength; a regra do contrato vale para todos os campos.
      var instagramField = form.querySelector('[name="instagram"]');
      if (instagramField) instagramField.required = false; // HTML das LPs ainda marca required

      form.addEventListener('input', function (event) {
        if (event.target.setCustomValidity) event.target.setCustomValidity('');
      });

      form.addEventListener('submit', async function (event) {
        event.preventDefault();
        var errors = leadErrors(Object.fromEntries(new FormData(form)));
        ['nome', 'telefone', 'email', 'instagram', 'faturamento'].forEach(function (name) {
          var field = form.querySelector('[name="' + name + '"]');
          if (field) field.setCustomValidity(errors[name] || '');
        });
        if (!form.reportValidity()) return;
        if (!source) {
          setStatus(status, 'Não foi possível iniciar o envio. Atualize a página e tente novamente.', true);
          return;
        }

        submit.disabled = true;
        submit.setAttribute('aria-busy', 'true');
        setStatus(status, 'Registrando seus dados…', false);

        var data = new FormData(form);
        var payload = {
          submission_id: submissionId(),
          nome: compact(data.get('nome')),
          telefone: compact(data.get('telefone')),
          email: compact(data.get('email')).toLowerCase(),
          instagram: compact(data.get('instagram')),
          faturamento: compact(data.get('faturamento')),
          source: source,
          path: window.location.pathname,
          attribution: attribution()
        };

        try {
          var response = await fetch(ENDPOINT, {
            method: 'POST',
            mode: 'cors',
            credentials: 'omit',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload)
          });
          var result = await response.json().catch(function () { return {}; });
          if (!response.ok || !result.redirect_url) throw new Error(result.error || 'Falha ao registrar o lead');

          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({
            event: 'generate_lead',
            page_type: 'local_service',
            page_slug: source,
            lead_source: payload.attribution.utm_source || 'organico',
            lead_medium: payload.attribution.utm_medium || 'organico'
          });
          window.location.assign(result.redirect_url);
        } catch (error) {
          setStatus(status, 'Não foi possível registrar seus dados agora. Revise as informações e tente novamente.', true);
          submit.disabled = false;
          submit.removeAttribute('aria-busy');
        }
      });
    });
  });
}());
