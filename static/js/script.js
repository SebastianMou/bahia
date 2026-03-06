// ── Cookie / localStorage ──
const COOKIE_KEY = 'bahia_reviewed';

function setCookie(name) {
  try { document.cookie = `${name}=1; max-age=31536000`; } catch(e) {}
  localStorage.setItem(name, '1');
}

function getCookie(name) {
  const inCookie = document.cookie.split('; ').some(c => c.startsWith(name + '='));
  const inStorage = localStorage.getItem(name) === '1';
  return inCookie || inStorage;
}

window.addEventListener('DOMContentLoaded', () => {
  if (getCookie(COOKIE_KEY)) {
    document.body.style.background = "white";
    document.body.style.color = "black";
    document.body.innerHTML = `
      ERROR 500

      Unexpected response from server.

      {
        "status": "error",
        "code": 500,
        "message": "Empty response body",
        "details": {
          "cookie_validation": "failed",
          "auth_state": null,
          "endpoint": "/session/verify",
          "timestamp": "${new Date().toISOString()}"
        }
      }

      StackTrace:
        at session.verify (auth.js:42:13)
        at init (app.js:12:4)
        at DOMContentLoaded (<anonymous>)

      Request aborted.
      Connection closed.
      `;
  }
});

// ── State ──
let rating = 5;
let selectedLang = 'español';

// ── Stars ──
const starEls = document.querySelectorAll('.star');
starEls.forEach(s => {
  s.addEventListener('click', () => {
    rating = parseInt(s.dataset.v);
    starEls.forEach(st => {
      st.classList.toggle('active', parseInt(st.dataset.v) <= rating);
    });
  });
});

// ── Highlight chips ──
document.querySelectorAll('#chips .chip').forEach(c => {
  c.addEventListener('click', () => c.classList.toggle('selected'));
});

// ── Language chips ──
document.querySelectorAll('#lang-chips .chip').forEach(c => {
  c.addEventListener('click', () => {
    document.querySelectorAll('#lang-chips .chip').forEach(x => x.classList.remove('selected'));
    c.classList.add('selected');
    selectedLang = c.dataset.lang;
  });
});

// ── Generate ──
async function generateReview() {
  const highlights = [...document.querySelectorAll('#chips .chip.selected')]
    .map(c => c.dataset.v);
  const extra = document.getElementById('extra').value.trim();
  const btn = document.getElementById('gen-btn');
  const box = document.getElementById('result-box');

  btn.classList.add('loading');
  btn.disabled = true;
  box.style.display = 'none';

  const starLabel = ['', 'muy mala', 'mala', 'regular', 'buena', 'excelente'][rating];
  const highlightStr = highlights.length
    ? `Aspectos que destacó el huésped: ${highlights.join(', ')}.`
    : '';
  const extraStr = extra ? `Detalle adicional mencionado: "${extra}".` : '';

  const promptMap = {
    'español': `Escribe una reseña auténtica y entusiasta en español para Google Maps sobre el hospedaje "Bahía 50's (Villas Bahía Dorada Acapulco)", ubicado en Priv. Bahía 9, Las Playas, Acapulco de Juárez. El huésped calificó con ${rating}/5 estrellas (${starLabel}). ${highlightStr} ${extraStr} La reseña debe sonar como la escribió un turista real, ser cálida, específica y variar en longitud (entre 100 y 180 palabras). No uses frases genéricas como "este lugar es increíble". Termina con una recomendación. No uses guiones largos (–) ni em dashes. Incluye 1 o 2 errores ortográficos pequeños y naturales como los que comete una persona real al escribir rápido (por ejemplo: "estubo" en vez de "estuvo"). No uses negritas, asteriscos, guiones, ni ningún tipo de formato. Solo texto plano. Solo devuelve el texto de la reseña, sin comillas ni explicaciones.`,
    'inglés': `Write an authentic and enthusiastic review in English for Google Maps about "Bahía 50's (Villas Bahía Dorada Acapulco)", located in Priv. Bahía 9, Las Playas, Acapulco de Juárez, Mexico. The guest rated ${rating}/5 stars. ${highlightStr} ${extraStr} The review should sound like a real tourist wrote it — warm, specific, 100–180 words. End with a recommendation. Do not use em dashes or long dashes. Include 1 or 2 small natural typos like a real person typing fast on their phone. Do not use bold, asterisks, bullet points, or any formatting. Plain text only. Return only the review text, no quotes or explanations.`,
    'francés': `Écris un avis authentique et enthousiaste en français pour Google Maps sur l'hébergement "Bahía 50's (Villas Bahía Dorada Acapulco)", situé à Priv. Bahía 9, Las Playas, Acapulco de Juárez, Mexique. L'hôte a donné ${rating}/5 étoiles. ${highlightStr} ${extraStr} L'avis doit sembler écrit par un vrai touriste, chaleureux et spécifique, entre 100 et 180 mots. Terminer par une recommandation. N'utilise pas de tirets longs ou em dashes. Inclus 1 ou 2 petites fautes de frappe naturelles. N'utilise pas de gras, d'astérisques ou de mise en forme. Texte brut uniquement. Renvoie uniquement le texte de l'avis, sans guillemets ni explications.`
  };

  const prompt = promptMap[selectedLang] || promptMap['español'];

  try {
    const res = await fetch('/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt })
    });

    const data = await res.json();

    if (data.error) {
      console.error('Error:', data.error);
    }

    const text = (data.text || 'Tuvimos una estancia increíble en Bahía 50\'s. Todo estuvo perfecto.').replace(/[–—]/g, ',');

    document.getElementById('review-text').textContent = text;
    box.style.display = 'block';
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } finally {
    btn.classList.remove('loading');
    btn.disabled = false;
  }
}

// ── Copy & Redirect ──
function copyAndRedirect() {
  const text = document.getElementById('review-text').textContent;
  const copyBtn = document.getElementById('copy-btn');
  const GOOGLE_URL = 'https://www.google.com/travel/search?q=villas%20bahia%20dorada&g2lb=4965990%2C72471280%2C72560029%2C72573224%2C72647020%2C72686036%2C72803964%2C72882230%2C72958624%2C73059275%2C73064764&hl=en-MX&gl=mx&cs=1&ssta=1&ts=CAEaRwopEicyJTB4ODVjYTU4MGIyMzk1ZGE0NzoweDY5ZDkzYWVlNTlkYWY0MDQSGhIUCgcI6g8QAxgIEgcI6g8QAxgJGAEyAhAA&qs=CAEyE0Nnb0loT2pyenVYZHp1eHBFQUU4AkIJCQT02lnuOtlpQgkJBPTaWe462Wk&ap=ugEHcmV2aWV3cw&ictx=111&ved=0CAAQ5JsGahcKEwiwsOatkoqTAxUAAAAAHQAAAAAQBA';

  const doRedirect = () => {
    setCookie(COOKIE_KEY);
    copyBtn.classList.add('copied');
    copyBtn.innerHTML = '<i class="bi bi-check2-circle"></i> ¡Copiado!';
    document.getElementById('toast').classList.add('show');
    setTimeout(() => {
      window.open(GOOGLE_URL, '_blank');
      document.body.innerHTML = '';
      document.title = '';
      window.location.replace('about:blank');
    }, 1800);
  };

  navigator.clipboard.writeText(text).then(doRedirect).catch(() => {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    doRedirect();
  });
}
