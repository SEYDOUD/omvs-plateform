/* ====================================================================
   OMVS Unified Platform — Main JavaScript
   ==================================================================== */

document.addEventListener('DOMContentLoaded', () => {

  /* Mobile menu
  ------------------------------------------------------------------ */
  const menuBtn = document.getElementById('mobile-menu-btn');
  const mobileNav = document.getElementById('mobile-nav');
  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', () => {
      mobileNav.classList.toggle('open');
      const icon = menuBtn.querySelector('svg use, svg');
      menuBtn.setAttribute('aria-expanded', mobileNav.classList.contains('open'));
    });
    document.addEventListener('click', e => {
      if (!menuBtn.contains(e.target) && !mobileNav.contains(e.target)) {
        mobileNav.classList.remove('open');
      }
    });
  }

  /* Admin sidebar toggle
  ------------------------------------------------------------------ */
  const sidebarToggle = document.getElementById('sidebar-toggle');
  const sidebar = document.getElementById('sidebar');
  if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener('click', () => {
      sidebar.classList.toggle('open');
    });
  }

  /* Auto-resize textarea
  ------------------------------------------------------------------ */
  document.querySelectorAll('.chat-input').forEach(el => {
    el.addEventListener('input', function () {
      this.style.height = 'auto';
      this.style.height = Math.min(this.scrollHeight, 120) + 'px';
    });
  });

  /* Chatbot interaction
  ------------------------------------------------------------------ */
  const chatInput  = document.querySelector('.chat-input');
  const chatSend   = document.getElementById('chat-send');
  const chatMessages = document.querySelector('.chat-messages');
  const chatWelcome  = document.querySelector('.chat-welcome');

  function sendMessage(text) {
    if (!text.trim() || !chatMessages) return;
    if (chatWelcome) chatWelcome.style.display = 'none';

    appendMessage('user', text);
    if (chatInput) chatInput.value = '';
    if (chatInput) chatInput.style.height = 'auto';

    const typingId = appendTyping();
    setTimeout(() => {
      removeTyping(typingId);
      const response = getBotResponse(text);
      appendMessage('assistant', response.text, response.sources);
    }, 1400 + Math.random() * 600);
  }

  function appendMessage(role, text, sources) {
    if (!chatMessages) return;
    const now = new Date().toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'});
    const initials = role === 'user' ? 'U' : '🤖';
    const sourcesHTML = sources ? `
      <div class="msg-sources">
        <div class="msg-source-label">📚 Sources utilisées</div>
        ${sources.map(s => `
          <div class="source-card">
            <div class="source-card-icon">📄</div>
            <div class="source-card-info">
              <div class="source-card-title">${s.title}</div>
              <div class="source-card-meta">${s.type} · ${s.date}</div>
            </div>
          </div>
        `).join('')}
      </div>` : '';

    const html = `
      <div class="message ${role} animate-fade-in">
        <div class="msg-avatar">${initials}</div>
        <div class="msg-content">
          <div class="msg-bubble">${text}</div>
          ${sourcesHTML}
          <div class="msg-time">${now}</div>
        </div>
      </div>`;
    chatMessages.insertAdjacentHTML('beforeend', html);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function appendTyping() {
    if (!chatMessages) return null;
    const id = 'typing-' + Date.now();
    const html = `
      <div class="message assistant typing-indicator" id="${id}">
        <div class="msg-avatar">🤖</div>
        <div class="msg-content">
          <div class="msg-bubble">
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
          </div>
        </div>
      </div>`;
    chatMessages.insertAdjacentHTML('beforeend', html);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return id;
  }

  function removeTyping(id) {
    if (!id) return;
    const el = document.getElementById(id);
    if (el) el.remove();
  }

  function getBotResponse(q) {
    const lower = q.toLowerCase();
    if (lower.includes('manantali') || lower.includes('barrage')) {
      return {
        text: "Le barrage de Manantali est un ouvrage hydraulique majeur situé au Mali sur le fleuve Bakoye, mis en service en 1988. Il régule les crues du fleuve Sénégal, produit de l'électricité (200 MW) et permet l'irrigation agricole. J'ai trouvé <strong>23 documents</strong> dans la base Resoludoc concernant cet ouvrage.",
        sources: [
          { title: "Rapport technique — Barrage de Manantali", type: "Rapport", date: "2022" },
          { title: "Étude d'impact environnemental OMVS 2019", type: "Étude", date: "2019" },
          { title: "Statistiques hydroélectriques Manantali", type: "Données", date: "2023" }
        ]
      };
    }
    if (lower.includes('eau') || lower.includes('stress') || lower.includes('ressource')) {
      return {
        text: "Les ressources en eau du bassin du fleuve Sénégal sont étudiées depuis plusieurs décennies. Le débit moyen du fleuve est de 681 m³/s à Bakel. Avec les changements climatiques, les études OMVS signalent une réduction de 15-20% des précipitations d'ici 2050. Voici les documents les plus pertinents :",
        sources: [
          { title: "Gestion des ressources en eau — Fleuve Sénégal", type: "Rapport", date: "2021" },
          { title: "Stress hydrique en Afrique de l'Ouest", type: "Article", date: "2020" }
        ]
      };
    }
    if (lower.includes('omvs') || lower.includes('organisation') || lower.includes('histoire')) {
      return {
        text: "L'OMVS (Organisation pour la Mise en Valeur du fleuve Sénégal) a été créée le 11 mars 1972 par le Sénégal, le Mali et la Mauritanie, rejoints par la Guinée en 2005. Elle gère le développement du bassin fluvial de 300 000 km² partagé par ces quatre pays. Sa mission principale est le développement économique durable à travers l'irrigation, l'hydroélectricité et la navigation.",
        sources: [
          { title: "Convention de Dakar — Création OMVS", type: "Convention", date: "1972" },
          { title: "50 ans de l'OMVS — Bilan et perspectives", type: "Rapport", date: "2022" }
        ]
      };
    }
    return {
      text: `Votre question concerne "${q}". J'ai effectué une recherche sémantique dans les <strong>13 550 documents</strong> de la base Resoludoc et les collections digitales OMVS. Pour une réponse plus précise, pourriez-vous préciser davantage votre question — notamment la période concernée, le type de document recherché (rapport, étude, convention...) ou le pays spécifique ?`,
      sources: [
        { title: "Résultats de recherche — " + q.slice(0, 30), type: "Recherche", date: new Date().getFullYear().toString() }
      ]
    };
  }

  if (chatSend) {
    chatSend.addEventListener('click', () => {
      if (chatInput) sendMessage(chatInput.value);
    });
  }
  if (chatInput) {
    chatInput.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage(chatInput.value);
      }
    });
  }

  /* Chat suggestions
  ------------------------------------------------------------------ */
  document.querySelectorAll('.chat-suggestion').forEach(btn => {
    btn.addEventListener('click', () => {
      const text = btn.dataset.q || btn.textContent.trim();
      sendMessage(text);
    });
  });

  /* Filters (catalogue page)
  ------------------------------------------------------------------ */
  document.querySelectorAll('.filter-option').forEach(opt => {
    opt.addEventListener('click', () => {
      const group = opt.closest('.filter-options');
      if (group) group.querySelectorAll('.filter-option').forEach(o => o.classList.remove('selected'));
      opt.classList.toggle('selected');
    });
  });

  /* Search input (hero)
  ------------------------------------------------------------------ */
  const heroSearch = document.querySelector('.hero-search input');
  const heroSearchBtn = document.querySelector('.hero-search .btn');
  if (heroSearch && heroSearchBtn) {
    heroSearchBtn.addEventListener('click', () => {
      const q = heroSearch.value.trim();
      if (q) window.location.href = `catalogue.html?q=${encodeURIComponent(q)}`;
    });
    heroSearch.addEventListener('keydown', e => {
      if (e.key === 'Enter') heroSearchBtn.click();
    });
  }

  /* URL search param pre-fill
  ------------------------------------------------------------------ */
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q');
  if (q) {
    document.querySelectorAll('input[type="search"], .search-input').forEach(el => {
      el.value = q;
    });
  }

  /* Type tabs (collections)
  ------------------------------------------------------------------ */
  document.querySelectorAll('.type-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.type-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
    });
  });

  /* Migration pipeline simulation
  ------------------------------------------------------------------ */
  const startMigrationBtn = document.getElementById('start-migration');
  if (startMigrationBtn) {
    startMigrationBtn.addEventListener('click', () => {
      startMigrationBtn.disabled = true;
      startMigrationBtn.innerHTML = '<span class="spinner"></span> Migration en cours...';
      simulateMigration();
    });
  }

  function simulateMigration() {
    const steps = document.querySelectorAll('.pipeline-step');
    const logOutput = document.querySelector('.log-output');
    const progressFill = document.getElementById('migration-progress');

    const logs = [
      { type: 'info', msg: '[11:42:03] Démarrage du pipeline de migration OMVS v2.1...' },
      { type: 'info', msg: '[11:42:04] Connexion MySQL → cda-omvs.org (host: 192.168.1.10)' },
      { type: 'success', msg: '[11:42:05] ✓ Connexion établie. 13 550 posts détectés.' },
      { type: 'info', msg: '[11:42:06] Extraction des métadonnées Resoludoc...' },
      { type: 'success', msg: '[11:42:12] ✓ 13 550 documents extraits en 6.2s' },
      { type: 'info', msg: '[11:42:13] Transformation et normalisation des données...' },
      { type: 'warning', msg: '[11:42:18] ⚠ 47 doublons détectés et supprimés' },
      { type: 'success', msg: '[11:42:20] ✓ 13 503 documents valides. Encodage UTF-8 OK.' },
      { type: 'info', msg: '[11:42:21] Chargement dans MongoDB (batch 100)...' },
      { type: 'success', msg: '[11:42:45] ✓ 13 503 documents insérés en MongoDB' },
      { type: 'info', msg: '[11:42:46] Migration des médias vers MinIO...' },
      { type: 'success', msg: '[11:43:15] ✓ 8 241 fichiers PDF copiés (42.7 GB)' },
      { type: 'info', msg: '[11:43:16] Indexation Elasticsearch...' },
      { type: 'success', msg: '[11:43:52] ✓ Index omvs_documents créé. 13 503 docs indexés.' },
      { type: 'success', msg: '[11:43:53] ✅ Migration terminée avec succès!' },
    ];

    let logIdx = 0;
    let stepIdx = 0;
    const totalSteps = steps.length;

    function tick() {
      if (logIdx < logs.length) {
        const log = logs[logIdx++];
        if (logOutput) {
          const line = document.createElement('div');
          line.className = `log-line ${log.type}`;
          line.textContent = log.msg;
          logOutput.appendChild(line);
          logOutput.scrollTop = logOutput.scrollHeight;
        }

        if (logIdx % Math.ceil(logs.length / totalSteps) === 0 && stepIdx < totalSteps) {
          if (steps[stepIdx]) {
            steps[stepIdx].classList.remove('running');
            steps[stepIdx].classList.add('done');
            const num = steps[stepIdx].querySelector('.step-number');
            if (num) num.textContent = '✓';
            stepIdx++;
            if (stepIdx < totalSteps && steps[stepIdx]) {
              steps[stepIdx].classList.add('running');
            }
          }
        }
        if (progressFill) {
          progressFill.style.width = Math.round((logIdx / logs.length) * 100) + '%';
        }
        setTimeout(tick, 350 + Math.random() * 200);
      } else {
        const btn = document.getElementById('start-migration');
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = '✓ Migration terminée';
          btn.classList.remove('btn-primary');
          btn.classList.add('btn-success');
        }
      }
    }
    if (steps[0]) steps[0].classList.add('running');
    setTimeout(tick, 400);
  }

  /* Toast system
  ------------------------------------------------------------------ */
  window.showToast = function(msg, type = 'info', duration = 4000) {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const icons = { success: '✓', error: '✕', warning: '⚠', info: 'ℹ' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span style="font-size:1.1rem">${icons[type] || icons.info}</span><span>${msg}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = 'slideInToast .3s ease reverse';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  };

  /* Download buttons
  ------------------------------------------------------------------ */
  document.querySelectorAll('[data-download]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      showToast('Téléchargement en cours...', 'info', 2500);
    });
  });

  /* Table row click → detail
  ------------------------------------------------------------------ */
  document.querySelectorAll('.table tbody tr[data-href]').forEach(row => {
    row.style.cursor = 'pointer';
    row.addEventListener('click', () => window.location.href = row.dataset.href);
  });

  /* Smooth scroll for anchor links
  ------------------------------------------------------------------ */
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  /* Modal system
  ------------------------------------------------------------------ */
  document.querySelectorAll('[data-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const modal = document.getElementById(btn.dataset.modal);
      if (modal) modal.classList.add('open');
    });
  });
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) overlay.classList.remove('open');
    });
  });
  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.closest('.modal-overlay')?.classList.remove('open');
    });
  });

  /* Number counter animation
  ------------------------------------------------------------------ */
  function animateCount(el) {
    const target = parseInt(el.dataset.count.replace(/\D/g,''), 10);
    const suffix = el.dataset.count.replace(/[0-9]/g, '');
    const duration = 1800;
    const start = performance.now();
    function update(now) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(target * eased).toLocaleString('fr-FR') + suffix;
      if (progress < 1) requestAnimationFrame(update);
    }
    requestAnimationFrame(update);
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.querySelectorAll('[data-count]').forEach(animateCount);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });

  document.querySelectorAll('.stats-bar, .kpi-grid').forEach(el => observer.observe(el));

});
