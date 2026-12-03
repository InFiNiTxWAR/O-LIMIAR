
/* ==========================================
   O LIMIAR — CENTRAL DE CONTROLE DO MESTRE
   Boss: Daniel Viana
========================================== */

const BOSS_FILE = `${import.meta.env.BASE_URL}data/characters/daniel.json`;
const MASTER_SESSION_KEY = 'limiar_master_access';

const bossContainer = document.querySelector('#boss-sheet');

let boss = null;
let activeTab = 'overview';

/* ==========================================
   PROTEÇÃO
========================================== */

function verifyMasterAccess() {
  if (sessionStorage.getItem(MASTER_SESSION_KEY) !== 'true') {
    window.location.replace('./index.html');
    return false;
  }

  return true;
}

/* ==========================================
   UTILITÁRIOS
========================================== */

function safe(value, fallback = 'Não informado') {
  return value === undefined || value === null || value === ''
    ? fallback
    : String(value);
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[char]);
}

function array(value) {
  return Array.isArray(value) ? value : [];
}

function percentage(current, max) {
  if (!max || max <= 0) return 0;
  return Math.max(0, Math.min(100, (current / max) * 100));
}

function getResource(resource, fallback) {
  return Number(resource?.initial ?? resource?.maximum ?? fallback);
}

function formatLabel(value) {
  return String(value)
    .replace(/([A-Z])/g, ' $1')
    .replace(/_/g, ' ')
    .replace(/^./, char => char.toUpperCase());
}

/* ==========================================
   CARREGAMENTO
========================================== */

async function loadBoss() {
  try {
    const response = await fetch(BOSS_FILE);

    if (!response.ok) {
      throw new Error('Não foi possível localizar o arquivo do Daniel.');
    }

    boss = await response.json();

    initializeRuntime();
    renderBoss();

  } catch (error) {
    console.error(error);

    bossContainer.innerHTML = `
      <div class="boss-error">
        <span class="section-label">FALHA NO ARQUIVO</span>
        <h2>ERRO AO CARREGAR O BOSS</h2>
        <p>${escapeHTML(error.message)}</p>
        <button onclick="location.reload()">TENTAR NOVAMENTE</button>
      </div>
    `;
  }
}

/* ==========================================
   RECURSOS TEMPORÁRIOS
========================================== */

function initializeRuntime() {
  const resources = boss.resources || {};

  boss._runtime = {
    hp: getResource(resources.health, 60),
    maxHP: Number(resources.health?.maximum ?? 60),

    sanity: getResource(resources.sanity, 20),
    maxSanity: Number(resources.sanity?.maximum ?? 20),

    energy: getResource(resources.energy, 20),
    maxEnergy: Number(resources.energy?.maximum ?? 20),

    stamina: getResource(resources.extremeStamina, 12),
    maxStamina: Number(resources.extremeStamina?.maximum ?? 12)
  };
}

/* ==========================================
   ESTRUTURA PRINCIPAL
========================================== */

function renderBoss() {
  const identity = boss.identity || {};
  const attributes = boss.attributes || {};
  const combat = boss.boss || {};
  const runtime = boss._runtime;

  const name = safe(boss.name, 'Daniel Viana');
  const nickname = safe(boss.nickname, 'A Voz');

  const token = boss.images?.token || '';

  const attributeEntries = Object.entries(attributes)
    .filter(([key]) => key !== 'total');

  const total = attributes.total ??
    attributeEntries.reduce((sum, [, value]) => sum + Number(value || 0), 0);

  bossContainer.innerHTML = `

    <div class="boss-dashboard">

      <!-- CABEÇALHO DO ARQUIVO -->

      <header class="dashboard-profile">

        <div class="dashboard-portrait">
          ${token
            ? `<img src="${escapeHTML(token)}" alt="Token de ${escapeHTML(name)}"
                onerror="this.style.display='none'">`
            : '<div class="portrait-placeholder">DV</div>'
          }
        </div>

        <div class="dashboard-identity">

          <div class="identity-overline">
            <span class="status-indicator"></span>
            REGISTRO ESPECIAL Nº 001
          </div>

          <span class="section-label">IDENTIDADE CONFIRMADA</span>

          <h2>${escapeHTML(name)}</h2>

          <p class="identity-nickname">${escapeHTML(nickname)}</p>

          <p class="identity-description">
            ${escapeHTML(boss.personality?.summary || 'Registro de ameaça classificado.')}
          </p>

          <div class="identity-tags">
            <span>ASSASSINO</span>
            <span>${escapeHTML(combat.threatLevel || 'Extremo')}</span>
            <span>NPC DO MESTRE</span>
          </div>

          <div class="identity-metadata">
            <span>CLASSIFICAÇÃO <strong>${escapeHTML(identity.classification || 'BOSS')}</strong></span>
            <span>LOCALIZAÇÃO <strong>${escapeHTML(identity.location || 'Desconhecida')}</strong></span>
            <span>STATUS <strong>${escapeHTML(identity.status || 'Desconhecido')}</strong></span>
          </div>

        </div>

      </header>

      <!-- NAVEGAÇÃO -->

      <nav class="dashboard-navigation" aria-label="Seções do arquivo">

        ${renderTabButton('overview', '01', 'Visão geral')}
        ${renderTabButton('abilities', '02', 'Capacidades')}
        ${renderTabButton('combat', '03', 'Combate')}
        ${renderTabButton('equipment', '04', 'Equipamentos')}
        ${renderTabButton('operations', '05', 'Operações')}
        ${renderTabButton('weaknesses', '06', 'Vulnerabilidades')}
        ${renderTabButton('secrets', '07', 'Segredos')}
        ${renderTabButton('profile', '08', 'Perfil pessoal')}
        ${renderTabButton('control', '09', 'Controle')}

      </nav>

      <!-- CONTEÚDO DAS ABAS -->

      <main class="dashboard-content">

        <section class="dashboard-panel active" data-panel="overview">
          ${renderOverview(attributeEntries, total, runtime, combat)}
        </section>

        <section class="dashboard-panel" data-panel="abilities">
          ${renderAbilities()}
        </section>

        <section class="dashboard-panel" data-panel="combat">
          ${renderCombat(combat)}
        </section>

        <section class="dashboard-panel" data-panel="equipment">
          ${renderEquipment()}
        </section>

        <section class="dashboard-panel" data-panel="operations">
          ${renderOperations()}
        </section>

        <section class="dashboard-panel" data-panel="weaknesses">
          ${renderWeaknesses()}
        </section>

        <section class="dashboard-panel classified-panel" data-panel="secrets">
          ${renderSecrets()}
        </section>

        <section class="dashboard-panel classified-panel" data-panel="profile">
          ${renderProfile()}
        </section>

        <section class="dashboard-panel" data-panel="control">
          ${renderControl()}
        </section>

      </main>

    </div>
  `;

  attachEvents();
  showTab(activeTab);
  updateAllStatusDisplays();
}

/* ==========================================
   BOTÕES DE NAVEGAÇÃO
========================================== */

function renderTabButton(id, number, label) {
  return `
    <button
      class="dashboard-tab ${id === activeTab ? 'active' : ''}"
      data-tab="${id}"
      type="button"
    >
      <span>${number}</span>
      ${escapeHTML(label)}
    </button>
  `;
}

function showTab(tab) {
  activeTab = tab;

  document.querySelectorAll('.dashboard-tab').forEach(button => {
    button.classList.toggle('active', button.dataset.tab === tab);
  });

  document.querySelectorAll('.dashboard-panel').forEach(panel => {
    panel.classList.toggle('active', panel.dataset.panel === tab);
  });

  const panel = document.querySelector(`[data-panel="${tab}"]`);

  if (panel) {
    panel.scrollTop = 0;
  }
}

/* ==========================================
   COMPONENTES VISUAIS
========================================== */

function renderSectionHeader(number, label, title, description = '') {
  return `
    <div class="panel-heading">
      <div>
        <span class="section-label">${number} — ${escapeHTML(label)}</span>
        <h3>${escapeHTML(title)}</h3>
        ${description ? `<p>${escapeHTML(description)}</p>` : ''}
      </div>
    </div>
  `;
}

function renderStatusCard(stat, label, current, max, large, small, colorClass) {
  return `
    <article class="status-card ${colorClass}">
      <div class="status-card-heading">
        <span>${escapeHTML(label)}</span>
        <strong id="${stat}-counter">${current} / ${max}</strong>
      </div>

      <div class="status-bar">
        <div
          class="status-fill"
          id="${stat}-bar"
          style="width:${percentage(current, max)}%">
        </div>
      </div>

      <div class="status-controls">
        <button type="button" data-stat="${stat}" data-change="-${large}">-${large}</button>
        <button type="button" data-stat="${stat}" data-change="-${small}">-${small}</button>
        <button type="button" data-stat="${stat}" data-change="${small}">+${small}</button>
        <button type="button" data-stat="${stat}" data-change="${large}">+${large}</button>
      </div>
    </article>
  `;
}

function renderList(title, items) {
  const list = array(items);

  if (!list.length) return '';

  return `
    <article class="data-card">
      <h4>${escapeHTML(title)}</h4>
      <ul>
        ${list.map(item => `<li>${escapeHTML(item)}</li>`).join('')}
      </ul>
    </article>
  `;
}

function renderEmpty(message) {
  return `<p class="empty-state">${escapeHTML(message)}</p>`;
}

/* ==========================================
   01 — VISÃO GERAL
========================================== */

function renderOverview(attributes, total, runtime, combat) {
  return `
    ${renderSectionHeader(
      '01',
      'ESTADO DO ALVO',
      'Condição atual',
      'Monitoramento dos recursos e parâmetros do assassino.'
    )}

    <div class="status-grid">
      ${renderStatusCard('hp', 'Pontos de vida', runtime.hp, runtime.maxHP, 10, 5, 'health')}
      ${renderStatusCard('sanity', 'Sanidade', runtime.sanity, runtime.maxSanity, 5, 1, 'sanity')}
      ${renderStatusCard('energy', 'Energia', runtime.energy, runtime.maxEnergy, 5, 1, 'energy')}
      ${renderStatusCard('stamina', 'Fôlego extremo', runtime.stamina, runtime.maxStamina, 3, 1, 'stamina')}
    </div>

    ${renderSectionHeader(
      '02',
      'PARÂMETROS',
      'Atributos do assassino',
      'Distribuição de pontos e características de combate.'
    )}

    <div class="attributes-grid">
      ${attributes.map(([key, value]) => `
        <div class="attribute-card">
          <span>${escapeHTML(key.toUpperCase())}</span>
          <strong>${escapeHTML(value)}</strong>
        </div>
      `).join('')}
    </div>

    <div class="total-points">
      <span>TOTAL DE PONTOS</span>
      <strong>${escapeHTML(total)}</strong>
    </div>

    <div class="combat-details">
      ${renderInfoCard('RESISTÊNCIA', combat.resistance || 'Muito alta')}
      ${renderInfoCard('AMEAÇA', combat.threatLevel || 'Extremo')}
      ${renderInfoCard('ESTILO DE COMBATE', combat.combatStyle || 'Caçador estratégico')}
      ${renderInfoCard('FUNÇÃO', combat.combatRole || 'Predador')}
    </div>
  `;
}

function renderInfoCard(label, value) {
  return `
    <div class="info-card">
      <span>${escapeHTML(label)}</span>
      <strong>${escapeHTML(value)}</strong>
    </div>
  `;
}

/* ==========================================
   02 — CAPACIDADES
========================================== */

function renderAbilities() {
  const buffs = array(boss.areaBuffs);
  const abilities = array(boss.abilities);
  const exclusive = boss.exclusiveAbility || {};

  return `
    ${renderSectionHeader('03', 'VANTAGENS', 'Bônus e especializações')}

    <div class="data-grid">
      ${buffs.length
        ? buffs.map(item => renderEntry(item, true)).join('')
        : renderEmpty('Nenhum bônus cadastrado.')
      }
    </div>

    ${renderSectionHeader('04', 'CAPACIDADES', 'Habilidades especiais')}

    <div class="data-grid">
      ${abilities.length
        ? abilities.map(item => renderEntry(item)).join('')
        : renderEmpty('Nenhuma habilidade cadastrada.')
      }
    </div>

    <div class="exclusive-card">
      <span class="section-label">HABILIDADE EXCLUSIVA</span>
      <h3>${escapeHTML(exclusive.name || 'A Voz')}</h3>
      <span class="exclusive-type">${escapeHTML(exclusive.type || 'Habilidade exclusiva')}</span>
      <p>${escapeHTML(exclusive.description || '')}</p>
      ${exclusive.effect ? `<p>${escapeHTML(exclusive.effect)}</p>` : ''}
    </div>
  `;
}

/* ==========================================
   03 — COMBATE
========================================== */

function renderCombat(combat) {
  const weapons = array(boss.weapons);
  const phases = array(combat.phases);

  return `
    ${renderSectionHeader(
      '05',
      'ARMAMENTO',
      'Arsenal do assassino',
      'Armas disponíveis e seus parâmetros de dano.'
    )}

    <div class="data-grid">
      ${weapons.length
        ? weapons.map(renderWeapon).join('')
        : renderEmpty('Nenhuma arma cadastrada.')
      }
    </div>

    ${renderSectionHeader(
      '06',
      'PROTOCOLO DE COMBATE',
      'Fases e comportamentos',
      'O comportamento de Daniel muda conforme seus pontos de vida.'
    )}

    <div class="phase-timeline">
      ${phases.length
        ? phases.map((phase, index) => renderPhase(phase, index)).join('')
        : renderEmpty('Nenhuma fase cadastrada.')
      }
    </div>
  `;
}

/* ==========================================
   04 — EQUIPAMENTOS
========================================== */

function renderEquipment() {
  const inventory = array(boss.inventory);
  const armory = array(boss.armory);

  return `
    ${renderSectionHeader(
      '07',
      'INVENTÁRIO',
      'Equipamentos do Daniel',
      'Objetos que o assassino carrega consigo.'
    )}

    <div class="data-grid inventory-grid">
      ${inventory.length
        ? inventory.map(renderInventoryItem).join('')
        : renderEmpty('Nenhum equipamento cadastrado.')
      }
    </div>

    ${renderSectionHeader(
      '08',
      'RESERVA',
      'Arsenal da propriedade',
      'Armas escondidas ou reservadas para momentos específicos.'
    )}

    <div class="data-grid">
      ${armory.length
        ? armory.map(item => renderEntry(item, true)).join('')
        : renderEmpty('Nenhuma arma reservada.')
      }
    </div>
  `;
}

/* ==========================================
   05 — OPERAÇÕES
========================================== */

function renderOperations() {
  const tactics = boss.tactics || {};

  return `
    ${renderSectionHeader(
      '09',
      'ESTRATÉGIA',
      'Comportamento operacional',
      'Procedimentos e prioridades durante a sessão.'
    )}

    <div class="data-grid">
      ${renderList('Sequência preferencial', tactics.preferredSequence)}
      ${renderList('Prioridades', tactics.priorities)}
      ${renderList('Ações ambientais', tactics.environmentalActions)}
    </div>

    <div class="operational-note">
      <span class="section-label">DIRETRIZ OPERACIONAL</span>
      <p>Daniel não precisa aparecer para iniciar uma perseguição. Seu maior recurso é o domínio do ambiente e a capacidade de manipular os sobreviventes.</p>
    </div>
  `;
}

/* ==========================================
   06 — VULNERABILIDADES
========================================== */

function renderWeaknesses() {
  const weaknesses = array(boss.weaknesses);

  return `
    ${renderSectionHeader(
      '10',
      'PONTOS FRACOS',
      'Vulnerabilidades conhecidas',
      'Informações que os jogadores podem utilizar contra Daniel.'
    )}

    <div class="data-grid">
      ${weaknesses.length
        ? weaknesses.map(item => renderEntry(item, true)).join('')
        : renderEmpty('Nenhuma vulnerabilidade cadastrada.')
      }
    </div>
  `;
}

/* ==========================================
   07 — SEGREDOS
========================================== */

function renderSecrets() {
  return `
    <div class="classified-warning">
      <span class="classified-stamp">CONFIDENCIAL</span>
      <span class="section-label">ACESSO EXCLUSIVO AO MESTRE</span>
      <h3>Informações que não devem chegar aos jogadores.</h3>
    </div>

    <div class="data-grid secrets-grid">
      ${renderObject(boss.secrets)}
    </div>
  `;
}

/* ==========================================
   08 — PERFIL PESSOAL
========================================== */

function renderProfile() {
  const motivation = boss.motivation || {};
  const biography = boss.biography || {};

  return `
    ${renderSectionHeader(
      '11',
      'PERFIL PSICOLÓGICO',
      'Motivação e obsessões'
    )}

    <div class="data-grid">
      ${renderObject(motivation)}
    </div>

    ${renderSectionHeader(
      '12',
      'ARQUIVO PESSOAL',
      'Biografia e informações'
    )}

    <div class="biography-card">
      <span class="section-label">HISTÓRICO</span>
      <p>${escapeHTML(biography.summary || '')}</p>
    </div>

    <div class="quote-card">
      <span class="section-label">FRASE</span>
      <blockquote>${escapeHTML(biography.quote || '')}</blockquote>
    </div>

    <div class="data-grid">
      <article class="data-card">
        <h4>Crença</h4>
        <p>${escapeHTML(biography.belief || '')}</p>
      </article>

      <article class="data-card">
        <h4>Verdade final</h4>
        <p>${escapeHTML(biography.finalTruth || '')}</p>
      </article>
    </div>

    ${renderSectionHeader('13', 'ANOTAÇÕES', 'Observações do mestre')}

    <div class="data-grid">
      ${renderList('Informações importantes', boss.masterNotes?.important)}
      ${renderList('Balanceamento', boss.masterNotes?.balance)}
    </div>
  `;
}

/* ==========================================
   09 — CONTROLE
========================================== */

function renderControl() {
  return `
    ${renderSectionHeader(
      '14',
      'GERENCIAMENTO',
      'Controle da sessão',
      'Ferramentas administrativas do arquivo de Daniel Viana.'
    )}

    <div class="control-warning">
      <span class="section-label">ATENÇÃO</span>
      <p>Os valores alterados nesta página são temporários. Recarregar o painel restaura os valores iniciais definidos no JSON.</p>
    </div>

    <div class="control-summary">
      <div>
        <span>ARQUIVO</span>
        <strong>DANIEL.JSON</strong>
      </div>
      <div>
        <span>CLASSIFICAÇÃO</span>
        <strong>CONFIDENCIAL</strong>
      </div>
      <div>
        <span>ACESSO</span>
        <strong>EXCLUSIVO DO MESTRE</strong>
      </div>
    </div>

    <div class="master-actions">
      <button type="button" class="danger-button" id="reset-boss">
        RESTAURAR STATUS
      </button>

      <button type="button" class="secondary-button" id="logout-master">
        ENCERRAR ACESSO
      </button>
    </div>
  `;
}

/* ==========================================
   CARTÕES DE DADOS
========================================== */

function renderEntry(item, extended = false) {
  if (typeof item === 'string') {
    return `
      <article class="data-card">
        <p>${escapeHTML(item)}</p>
      </article>
    `;
  }

  if (!item || typeof item !== 'object') return '';

  const title = safe(item.name || item.title || item.id, 'Registro');
  const description = item.description || item.effect || '';
  const excluded = [
    'id', 'name', 'title', 'description', 'effect',
    'bonus', 'type', 'tests', 'exploitation',
    'behavior', 'advantages', 'limitations'
  ];

  const extra = extended
    ? Object.entries(item)
        .filter(([key, value]) =>
          !excluded.includes(key) &&
          (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
        )
        .map(([key, value]) => `
          <p class="card-detail">
            <span>${escapeHTML(formatLabel(key))}</span>
            <strong>${escapeHTML(value)}</strong>
          </p>
        `).join('')
    : '';

  return `
    <article class="data-card">

      <h4>${escapeHTML(title)}</h4>

      ${item.type ? `<span class="card-tag">${escapeHTML(item.type)}</span>` : ''}
      ${item.bonus !== undefined ? `<span class="card-bonus">+${escapeHTML(item.bonus)}</span>` : ''}

      ${description ? `<p>${escapeHTML(description)}</p>` : ''}

      ${item.tests ? `<p><strong>Testes:</strong> ${escapeHTML(array(item.tests).join(', '))}</p>` : ''}
      ${item.exploitation ? `<p><strong>Como explorar:</strong> ${escapeHTML(item.exploitation)}</p>` : ''}

      ${renderList('Comportamentos', item.behavior)}
      ${renderList('Vantagens', item.advantages)}
      ${renderList('Limitações', item.limitations)}

      ${extra}

    </article>
  `;
}

/* ==========================================
   ARMAS
========================================== */

function renderWeapon(item) {
  return `
    <article class="weapon-card">

      <div class="weapon-topline">
        <span class="card-tag">${escapeHTML(item.category || 'Arma')}</span>
        <span class="weapon-equipped ${item.equipped ? 'is-equipped' : ''}">
          ${item.equipped ? 'EQUIPADA' : 'RESERVADA'}
        </span>
      </div>

      <h4>${escapeHTML(item.name || 'Arma')}</h4>

      <div class="weapon-damage">
        <span>DANO</span>
        <strong>${escapeHTML(item.damage || 'Não definido')}</strong>
      </div>

      <p>${escapeHTML(item.description || '')}</p>

      ${renderList('Vantagens', item.advantages)}
      ${renderList('Limitações', item.limitations)}

      ${item.special ? `
        <div class="weapon-special">
          <span class="section-label">${escapeHTML(item.special.name || 'Efeito especial')}</span>
          <p>${escapeHTML(item.special.description || '')}</p>
        </div>
      ` : ''}

      <div class="weapon-meta">
        <span>Tipo de dano <strong>${escapeHTML(item.damageType || 'Não definido')}</strong></span>
        <span>Alcance <strong>${escapeHTML(item.range || 'Não definido')}</strong></span>
      </div>

    </article>
  `;
}

/* ==========================================
   FASES
========================================== */

function renderPhase(phase, index) {
  const threshold = phase.healthAbove !== undefined
    ? `ACIMA DE ${phase.healthAbove} PV`
    : phase.healthAtOrBelow !== undefined
      ? `ATÉ ${phase.healthAtOrBelow} PV`
      : 'CONDIÇÃO ESPECIAL';

  return `
    <article class="phase-card">
      <div class="phase-marker">${String(index + 1).padStart(2, '0')}</div>

      <div class="phase-content">
        <span class="section-label">${escapeHTML(threshold)}</span>
        <h4>${escapeHTML(phase.name || 'Fase')}</h4>
        <p>${escapeHTML(phase.description || '')}</p>
        ${renderList('Comportamentos', phase.behavior)}
      </div>
    </article>
  `;
}

/* ==========================================
   INVENTÁRIO
========================================== */

function renderInventoryItem(item) {
  return `
    <article class="inventory-card">
      <div class="inventory-icon">${escapeHTML(String(item.name || 'E').charAt(0).toUpperCase())}</div>

      <div class="inventory-content">
        <h4>${escapeHTML(item.name || 'Equipamento')}</h4>
        <p>${escapeHTML(item.description || '')}</p>
        <span class="card-tag">ESPAÇOS: ${escapeHTML(item.spaces ?? 1)}</span>
      </div>
    </article>
  `;
}

/* ==========================================
   OBJETOS E SEGREDOS
========================================== */

function renderObject(object) {
  if (!object || typeof object !== 'object') return '';

  return Object.entries(object)
    .filter(([key]) => key !== 'masterOnly')
    .map(([key, value]) => {
      const title = formatLabel(key);

      if (Array.isArray(value)) {
        if (value.every(item => typeof item !== 'object')) {
          return renderList(title, value);
        }

        return `
          <article class="data-card">
            <h4>${escapeHTML(title)}</h4>
            ${value.map(item => renderEntry(item, true)).join('')}
          </article>
        `;
      }

      if (value && typeof value === 'object') {
        return `
          <article class="data-card">
            <h4>${escapeHTML(title)}</h4>
            <div class="nested-data">
              ${renderObject(value)}
            </div>
          </article>
        `;
      }

      return `
        <article class="data-card">
          <h4>${escapeHTML(title)}</h4>
          <p>${escapeHTML(value)}</p>
        </article>
      `;
    }).join('');
}

/* ==========================================
   CONTROLE DOS STATUS
========================================== */

const STAT_CONFIG = {
  hp: ['hp', 'maxHP'],
  sanity: ['sanity', 'maxSanity'],
  energy: ['energy', 'maxEnergy'],
  stamina: ['stamina', 'maxStamina']
};

function updateStatus(stat, change) {
  if (!boss?._runtime || !STAT_CONFIG[stat]) return;

  const [currentKey, maxKey] = STAT_CONFIG[stat];
  const runtime = boss._runtime;

  runtime[currentKey] = Math.max(
    0,
    Math.min(runtime[maxKey], runtime[currentKey] + change)
  );

  updateStatusDisplay(stat);
}

function updateStatusDisplay(stat) {
  const config = STAT_CONFIG[stat];
  if (!config || !boss?._runtime) return;

  const [currentKey, maxKey] = config;
  const current = boss._runtime[currentKey];
  const max = boss._runtime[maxKey];

  const counter = document.querySelector(`#${stat}-counter`);
  const bar = document.querySelector(`#${stat}-bar`);

  if (counter) counter.textContent = `${current} / ${max}`;
  if (bar) bar.style.width = `${percentage(current, max)}%`;
}

function updateAllStatusDisplays() {
  Object.keys(STAT_CONFIG).forEach(updateStatusDisplay);
}

function resetBossStatus() {
  if (!confirm('Deseja restaurar todos os status do Daniel?')) return;

  initializeRuntime();
  updateAllStatusDisplays();
}

/* ==========================================
   EVENTOS
========================================== */

function attachEvents() {
  document.querySelectorAll('[data-tab]').forEach(button => {
    button.addEventListener('click', () => {
      showTab(button.dataset.tab);
    });
  });

  document.querySelectorAll('[data-stat]').forEach(button => {
    button.addEventListener('click', () => {
      updateStatus(
        button.dataset.stat,
        Number(button.dataset.change)
      );
    });
  });

  document.querySelector('#reset-boss')?.addEventListener('click', resetBossStatus);

  document.querySelector('#logout-master')?.addEventListener('click', () => {
    if (!confirm('Deseja realmente encerrar o acesso do mestre?')) return;

    sessionStorage.removeItem(MASTER_SESSION_KEY);
    window.location.replace('./index.html');
  });
}

/* ==========================================
   INICIALIZAÇÃO
========================================== */

if (verifyMasterAccess()) {
  if (bossContainer) {
    loadBoss();
  } else {
    console.error('Elemento #boss-sheet não encontrado.');
  }
}
