/* ====================================================================
   OMVS — Chatbot Bubble Widget
   Floating chat button for all public pages
   ==================================================================== */

(function () {
  'use strict';

  /* ── Réponses simulées RAG ─────────────────────────────────────── */
  const RESPONSES = [
    {
      triggers: ['manantali', 'barrage'],
      text: 'Le barrage de Manantali (Mali) a été mis en service en 1988. Il produit <strong>200 MW</strong> d\'électricité et régule les crues du fleuve Sénégal. J\'ai trouvé <strong>23 documents</strong> dans la base Resoludoc à ce sujet.',
      sources: ['Rapport technique — Barrage Manantali 2022', 'Bilan hydroélectrique SOGEM 2023']
    },
    {
      triggers: ['eau', 'ressource', 'hydrologie', 'débit'],
      text: 'Le débit moyen du fleuve Sénégal à Bakel est de <strong>681 m³/s</strong>. Les études OMVS signalent une réduction possible de 15–20 % des précipitations d\'ici 2050 due aux changements climatiques.',
      sources: ['Rapport annuel ressources en eau 2024', 'Étude stress hydrique CILSS 2021']
    },
    {
      triggers: ['omvs', 'organisation', 'histoire', 'création', '1972'],
      text: 'L\'OMVS a été créée le <strong>11 mars 1972</strong> par le Sénégal, le Mali et la Mauritanie. La Guinée l\'a rejointe en 2005. Elle gère le développement durable du bassin versant de 300 000 km².',
      sources: ['Convention de Dakar — Création OMVS 1972', '50 ans de l\'OMVS — Bilan 2022']
    },
    {
      triggers: ['diama', 'saint-louis', 'delta'],
      text: 'Le barrage de Diama (1986) est situé à 23 km de Saint-Louis. Il empêche les remontées salines dans le delta et permet l\'irrigation de plus de 240 000 ha de terres agricoles.',
      sources: ['Rapport technique barrage Diama', 'Stratégie irrigation delta 2022']
    },
    {
      triggers: ['collection', 'photo', 'vidéo', 'discours', 'patrimoine'],
      text: 'Les collections digitales OMVS comprennent <strong>17 thématiques</strong> : 2 840 photographies historiques (1979–2020), 89 vidéos, 147 discours, des cartes et des magazines depuis 1979.',
      sources: ['Catalogue collections digitales OMVS']
    }
  ];

  function getBotReply(q) {
    const lower = q.toLowerCase();
    for (const r of RESPONSES) {
      if (r.triggers.some(t => lower.includes(t))) {
        return r;
      }
    }
    return {
      text: `Votre question concerne <strong>"${q.slice(0, 40)}"</strong>. Je recherche dans les 13 550 documents OMVS… Pour une réponse complète avec citations, consultez le <a href="chatbot.html" style="color:var(--primary);font-weight:600">Chatbot IA complet</a>.`,
      sources: []
    };
  }

  /* ── Création du HTML ──────────────────────────────────────────── */
  function buildWidget() {
    const wrapper = document.createElement('div');
    wrapper.id = 'omvs-chatbot-widget';
    wrapper.innerHTML = `
      <!-- Floating button -->
      <button class="cb-btn" id="cb-toggle" aria-label="Ouvrir le chatbot OMVS" title="Chatbot OMVS IA">
        <svg id="cb-icon-open" xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          <line x1="8" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="13" y2="14"/>
        </svg>
        <svg id="cb-icon-close" xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:none">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
        <span class="cb-badge" id="cb-badge">1</span>
      </button>

      <!-- Chat panel -->
      <div class="cb-panel" id="cb-panel" role="dialog" aria-label="Chatbot OMVS" aria-hidden="true">
        <!-- Header -->
        <div class="cb-header">
          <div class="cb-avatar">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73A2 2 0 0 1 10 4a2 2 0 0 1 2-2z"/>
              <circle cx="9" cy="13" r="1" fill="white"/><circle cx="15" cy="13" r="1" fill="white"/>
            </svg>
          </div>
          <div style="flex:1">
            <div class="cb-title">Assistant OMVS</div>
            <div class="cb-status"><span class="cb-status-dot"></span>En ligne · RAG sur 13 550 docs</div>
          </div>
          <a href="chatbot.html" title="Ouvrir en plein écran" style="color:rgba(255,255,255,.65);display:flex;align-items:center;padding:4px;border-radius:6px;transition:background .15s" onmouseover="this.style.background='rgba(255,255,255,.15)'" onmouseout="this.style.background='transparent'">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
          </a>
        </div>

        <!-- Messages / Welcome -->
        <div class="cb-messages" id="cb-messages">
          <div id="cb-welcome" class="cb-welcome">
            <div class="cb-welcome-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
            </div>
            <div class="cb-welcome-title">Bonjour, comment puis-je vous aider ?</div>
            <div class="cb-welcome-desc">Posez une question sur les documents, projets ou l'histoire de l'OMVS.</div>
            <div class="cb-suggestions">
              <button class="cb-suggestion" data-q="Quelles études sur le barrage de Manantali ?">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                Études sur le barrage de Manantali
              </button>
              <button class="cb-suggestion" data-q="Ressources en eau du fleuve Sénégal 2024">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M2 12h20"/><circle cx="12" cy="12" r="4"/></svg>
                Ressources en eau 2024
              </button>
              <button class="cb-suggestion" data-q="Comment fonctionne l'OMVS ?">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/></svg>
                Comment fonctionne l'OMVS ?
              </button>
            </div>
          </div>
        </div>

        <!-- Footer input -->
        <div class="cb-footer">
          <input
            type="text"
            class="cb-input"
            id="cb-input"
            placeholder="Posez votre question…"
            autocomplete="off"
            maxlength="300"
          >
          <button class="cb-send" id="cb-send" title="Envoyer">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          </button>
        </div>
        <div class="cb-cta">IA basée sur les documents OMVS · <a href="chatbot.html">Interface complète →</a></div>
      </div>
    `;
    document.body.appendChild(wrapper);
  }

  /* ── Logique ───────────────────────────────────────────────────── */
  function initWidget() {
    const toggleBtn = document.getElementById('cb-toggle');
    const panel     = document.getElementById('cb-panel');
    const badge     = document.getElementById('cb-badge');
    const iconOpen  = document.getElementById('cb-icon-open');
    const iconClose = document.getElementById('cb-icon-close');
    const messagesEl= document.getElementById('cb-messages');
    const welcomeEl = document.getElementById('cb-welcome');
    const inputEl   = document.getElementById('cb-input');
    const sendBtn   = document.getElementById('cb-send');
    let isOpen = false;
    let msgCount = 0;

    function toggle() {
      isOpen = !isOpen;
      panel.classList.toggle('open', isOpen);
      toggleBtn.classList.toggle('open', isOpen);
      panel.setAttribute('aria-hidden', !isOpen);
      iconOpen.style.display  = isOpen ? 'none' : '';
      iconClose.style.display = isOpen ? ''     : 'none';
      if (isOpen) {
        badge.style.display = 'none';
        setTimeout(() => inputEl.focus(), 280);
      }
    }

    toggleBtn.addEventListener('click', toggle);

    // Close on Escape
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && isOpen) toggle();
    });

    function appendMsg(role, html) {
      if (welcomeEl) welcomeEl.style.display = 'none';
      const time = new Date().toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'});
      const div = document.createElement('div');
      div.className = `cb-msg ${role}`;
      div.innerHTML = `
        <div class="cb-msg-av">${role === 'user' ? 'Vous' : 'IA'}</div>
        <div style="display:flex;flex-direction:column;gap:4px;max-width:80%">
          <div class="cb-bubble">${html}</div>
          <span style="font-size:.65rem;color:var(--text-muted);${role==='user'?'text-align:right':''}">${time}</span>
        </div>`;
      messagesEl.appendChild(div);
      messagesEl.scrollTop = messagesEl.scrollHeight;
      msgCount++;
    }

    function appendTyping() {
      const div = document.createElement('div');
      div.className = 'cb-msg bot';
      div.id = 'cb-typing';
      div.innerHTML = `
        <div class="cb-msg-av">IA</div>
        <div class="cb-bubble cb-typing">
          <span></span><span></span><span></span>
        </div>`;
      messagesEl.appendChild(div);
      messagesEl.scrollTop = messagesEl.scrollHeight;
      return div;
    }

    function sendMessage() {
      const txt = inputEl.value.trim();
      if (!txt) return;
      inputEl.value = '';
      appendMsg('user', txt);
      sendBtn.disabled = true;

      const typing = appendTyping();
      const delay = 1000 + Math.random() * 700;

      setTimeout(() => {
        typing.remove();
        const reply = getBotReply(txt);
        let html = reply.text;
        if (reply.sources && reply.sources.length) {
          html += `<div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border)">
            <div style="font-size:.65rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px">Sources</div>
            ${reply.sources.map(s => `<div style="font-size:.75rem;color:var(--primary);display:flex;align-items:center;gap:5px;margin:3px 0">
              <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
              ${s}</div>`).join('')}
          </div>`;
        }
        appendMsg('bot', html);
        sendBtn.disabled = false;
        inputEl.focus();
      }, delay);
    }

    sendBtn.addEventListener('click', sendMessage);
    inputEl.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); sendMessage(); }
    });

    // Suggestions
    document.querySelectorAll('.cb-suggestion').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!isOpen) toggle();
        inputEl.value = btn.dataset.q || btn.textContent.trim();
        setTimeout(sendMessage, 80);
      });
    });
  }

  /* ── Init ──────────────────────────────────────────────────────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { buildWidget(); initWidget(); });
  } else {
    buildWidget();
    initWidget();
  }

})();
