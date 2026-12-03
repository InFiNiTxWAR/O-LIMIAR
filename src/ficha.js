
import './ficha.css';

/* ==========================================
   O LIMIAR — SISTEMA DE FICHAS
========================================== */

const CHARACTER_FILES = {
    char_001: 'gabriel.json',
    char_002: 'helena.json',
    char_003: 'lucas.json',
    char_004: 'rafael.json',
    char_005: 'beatriz.json',
    char_006: 'caio.json',
    char_007: 'miguel.json',
    char_008: 'laura.json',
    char_009: 'andre.json',
    char_010: 'marina.json'
};

let character = null;
let resources = {};

/* ==========================================
   UTILITÁRIOS
========================================== */

const $ = selector => document.querySelector(selector);

function setText(selector, value, fallback = 'Não informado') {
    const element = $(selector);
    if (!element) return;

    element.textContent =
        value !== undefined && value !== null && value !== ''
            ? value
            : fallback;
}

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[character]);
}

function formatAppearance(appearance) {
    if (!appearance) return null;

    if (typeof appearance === 'string') return appearance;

    const details = [
        appearance.height && `Altura: ${appearance.height}`,
        appearance.body && `Constituição: ${appearance.body}`,
        appearance.hair && `Cabelo: ${appearance.hair}`,
        appearance.eyes && `Olhos: ${appearance.eyes}`,
        appearance.skin && `Pele: ${appearance.skin}`,
        appearance.details && `Detalhes: ${appearance.details}`,
        appearance.clothing && `Vestuário: ${appearance.clothing}`
    ].filter(Boolean);

    return details.join('\n');
}

function renderEmpty(element, message = 'Não informado.') {
    if (element) {
        element.innerHTML = `<li>${message}</li>`;
    }
}

/* ==========================================
   CARREGAR PERSONAGEM
========================================== */

/* ==========================================
   RENDERIZAR FICHA COMPLETA
========================================== */

function renderCharacter() {
    renderIdentity();
    renderProfile();
    renderAbility();
    renderBuffs();
    renderRelationships();
    renderInventory();
    renderConditions();
    renderBiography();
    renderAttributes();
}

async function loadCharacter() {
    const characterId = sessionStorage.getItem('limiar_character_id');

    if (!characterId || !CHARACTER_FILES[characterId]) {
        window.location.href = './index.html';
        return;
    }

    try {
        const filename = CHARACTER_FILES[characterId];

        const response = await fetch(
            `${import.meta.env.BASE_URL}data/characters/${filename}`
        );

        if (!response.ok) {
            throw new Error(`Não foi possível carregar ${filename}`);
        }

        character = await response.json();

        renderCharacter();
        initializeResources();
        restoreResources();
        updateResources();

    } catch (error) {
        console.error('Erro ao carregar ficha:', error);

        document.body.innerHTML = `
      <main style="
        min-height:100vh;
        display:grid;
        place-items:center;
        background:#080909;
        color:#eee;
        font-family:sans-serif;
        text-align:center;
        padding:30px;
      ">
        <div>
          <h1>ERRO AO CARREGAR A FICHA</h1>
          <p style="color:#999;margin-top:15px">
            ${escapeHTML(error.message)}
          </p>
          <button
            onclick="window.location.href='./index.html'"
            style="margin-top:25px;padding:12px 20px;cursor:pointer"
          >
            VOLTAR
          </button>
        </div>
      </main>
    `;
    }
}

/* ==========================================
   IDENTIDADE
========================================== */

function renderIdentity() {
    const identity = character.identity ?? {};

    setText('#sheet-name', character.name);
    setText('#sheet-archetype', identity.archetype);
    setText('#sheet-quote', identity.quote);
    setText('#sheet-age', `${character.age} anos`);
    setText('#sheet-origin', identity.origin);
    setText(
        '#sheet-course',
        [identity.course, identity.university].filter(Boolean).join(' — ')
    );

    setText('#sheet-record', character.id);

    const tokenElement = $('#sheet-token');
    const tokenPath = character.images?.token;

    if (tokenElement && tokenPath) {
        tokenElement.src = tokenPath.startsWith('/')
            ? `${import.meta.env.BASE_URL}${tokenPath.slice(1)}`
            : tokenPath;

        tokenElement.alt = `Token de ${character.name}`;

        tokenElement.onerror = () => {
            console.error('Não foi possível carregar o token:', tokenPath);
        };
    }
}

/* ==========================================
   PERSONALIDADE E APARÊNCIA
========================================== */

function renderProfile() {
    const personality = character.personality ?? {};

    setText(
        '#sheet-personality',
        personality.summary
    );

    setText(
        '#sheet-appearance',
        formatAppearance(character.appearance)
    );

    const traitsElement = $('#sheet-traits');
    const traits = personality.traits ?? [];

    if (!traitsElement) return;

    if (!traits.length) {
        traitsElement.innerHTML =
            '<span class="trait-tag">Não informado</span>';
        return;
    }

    traitsElement.innerHTML = traits.map(trait => `
    <span class="trait-tag">${escapeHTML(trait)}</span>
  `).join('');
}

/* ==========================================
   HABILIDADE EXCLUSIVA
========================================== */

function renderAbility() {
    const ability = character.exclusiveAbility ?? {};

    setText('#ability-name', ability.name);
    setText('#ability-description', ability.description);
    setText('#ability-effect', ability.effect);
}

/* ==========================================
   BÔNUS DE ÁREA
========================================== */

function renderBuffs() {
    const element = $('#area-buffs');
    if (!element) return;

    const buffs = character.areaBuffs ?? [];

    if (!buffs.length) {
        element.innerHTML = '<p>Não informado.</p>';
        return;
    }

    element.innerHTML = buffs.map(buff => `
    <article class="buff-card">
      <h3>${escapeHTML(buff.name)}</h3>
      <p>${escapeHTML(buff.description)}</p>
    </article>
  `).join('');
}

/* ==========================================
   RELACIONAMENTOS
========================================== */



function renderRelationships() {
  const container = document.querySelector('#relationships-list');

  if (!container) return;

  const relationships = character.relationships || [];
  const storageKey = `limiar_bonds_${character.id}`;

  // Recupera os pontos editados anteriormente neste dispositivo.
  let savedBonds = {};

  try {
    savedBonds = JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {
    savedBonds = {};
  }

  relationships.forEach((relationship, index) => {
    if (savedBonds[index] !== undefined) {
      relationship.value = Number(savedBonds[index]);
    }

    relationship.value = Math.max(
      -3,
      Math.min(3, Number(relationship.value) || 0)
    );
  });

  if (relationships.length === 0) {
    container.innerHTML = '<p class="empty-message">Nenhum vínculo registrado.</p>';
    return;
  }

  const classifications = {
    '-3': 'Ruptura',
    '-2': 'Conflito',
    '-1': 'Desconforto',
    '0': 'Neutro',
    '1': 'Positivo',
    '2': 'Próximo',
    '3': 'Laço profundo'
  };

  container.innerHTML = relationships.map((relationship, index) => {
    const value = relationship.value;

    const dots = [-3, -2, -1, 0, 1, 2, 3].map((dotValue) => {
      let color = 'neutral';

      if (dotValue < 0) color = 'negative';
      if (dotValue > 0) color = 'positive';

      return `
        <span class="bond-dot ${color} ${dotValue === value ? 'active' : ''}"></span>
      `;
    }).join('');

    return `
      <article class="relationship-card">
        <div class="relationship-top">
          <h3 class="relationship-name">
            ${escapeHTML(relationship.name || 'Personagem')}
          </h3>

          <span class="relationship-classification">
            ${classifications[value]}
          </span>
        </div>

        <div class="bond-scale">
          ${dots}
        </div>

        <p class="relationship-description">
          ${escapeHTML(relationship.justification || 'Nenhuma justificativa registrada.')}
        </p>

        <div class="bond-controls">
          <button
            type="button"
            class="bond-button decrease"
            data-bond-index="${index}"
            data-bond-change="-1"
            ${value <= -3 ? 'disabled' : ''}
            aria-label="Diminuir vínculo com ${escapeHTML(relationship.name)}"
          >−</button>

          <span class="bond-current">
            ${value > 0 ? '+' : ''}${value}
          </span>

          <button
            type="button"
            class="bond-button increase"
            data-bond-index="${index}"
            data-bond-change="1"
            ${value >= 3 ? 'disabled' : ''}
            aria-label="Aumentar vínculo com ${escapeHTML(relationship.name)}"
          >+</button>
        </div>
      </article>
    `;
  }).join('');

  // Eventos para aumentar ou diminuir os vínculos.
  container.querySelectorAll('.bond-button').forEach((button) => {
    button.addEventListener('click', () => {
      const index = Number(button.dataset.bondIndex);
      const change = Number(button.dataset.bondChange);
      const relationship = relationships[index];

      if (!relationship) return;

      relationship.value = Math.max(
        -3,
        Math.min(3, relationship.value + change)
      );

      // Salva os valores editados.
      const updatedBonds = {};

      relationships.forEach((item, i) => {
        updatedBonds[i] = item.value;
      });

      localStorage.setItem(storageKey, JSON.stringify(updatedBonds));

      // Atualiza as bolinhas, classificação e controles.
      renderRelationships();
    });
  });
}

function renderInventory() {
    const container = $('#inventory-list');
    const section = $('#inventory-section');
    const warning = $('#inventory-warning');
    const count = $('#inventory-count');
    const capacityBar = $('#inventory-capacity-bar');
    const form = $('#inventory-form');

    if (!container || !section || !warning || !count || !capacityBar || !form) {
        console.error('Elementos do inventário não encontrados no HTML.');
        return;
    }

    const storageKey = `limiar_inventory_${character.id}`;

    if (!character._inventoryLoaded) {
        try {
            const saved = localStorage.getItem(storageKey);

            if (saved !== null) {
                character.inventory = JSON.parse(saved);
            }
        } catch (error) {
            console.error('Erro ao carregar inventário:', error);
        }

        character.inventory = Array.isArray(character.inventory)
            ? character.inventory
            : [];

        character._inventoryLoaded = true;
    }

    const inventory = character.inventory;

    const strength = Number(character.attributes?.for) || 0;
    const energyMaximum = 5 + (strength * 5);
    const capacity = Math.ceil(energyMaximum / 2);

    const occupied = inventory.length;
    const overloaded = occupied > capacity;

    count.textContent = `${occupied} / ${capacity}`;

    const percentage = Math.min((occupied / capacity) * 100, 100);
    capacityBar.style.width = `${percentage}%`;

    section.classList.toggle('inventory-overloaded', overloaded);
    warning.hidden = !overloaded;
    capacityBar.classList.toggle('overloaded', overloaded);

    if (inventory.length === 0) {
        container.innerHTML = `
            <p class="empty-message">Nenhum objeto no inventário.</p>
        `;
    } else {
        container.innerHTML = inventory.map((item, index) => `
            <article class="inventory-item">
                <div class="inventory-item-icon">
                    ${String(index + 1).padStart(2, '0')}
                </div>

                <div class="inventory-item-information">
                    <h3>${escapeHTML(item.name || 'Objeto sem nome')}</h3>
                    <p>${escapeHTML(item.description || 'Sem observações.')}</p>
                    <span class="inventory-item-space">1 ESPAÇO</span>
                </div>

                <button
                    type="button"
                    class="inventory-remove-button"
                    data-remove-item="${index}"
                    aria-label="Descartar objeto"
                >×</button>
            </article>
        `).join('');
    }

    form.onsubmit = (event) => {
        event.preventDefault();

        const nameInput = $('#inventory-item-name');
        const descriptionInput = $('#inventory-item-description');

        const name = nameInput.value.trim();
        const description = descriptionInput.value.trim();

        if (!name) return;

        character.inventory.push({
            name,
            description,
            spaces: 1
        });

        localStorage.setItem(storageKey, JSON.stringify(character.inventory));

        nameInput.value = '';
        descriptionInput.value = '';

        renderInventory();
    };

    container.querySelectorAll('[data-remove-item]').forEach(button => {
        button.addEventListener('click', () => {
            const index = Number(button.dataset.removeItem);

            if (!Number.isInteger(index) || !character.inventory[index]) return;

            character.inventory.splice(index, 1);

            localStorage.setItem(storageKey, JSON.stringify(character.inventory));

            renderInventory();
        });
    });
}


/* ==========================================
   CONDIÇÕES
========================================== */

function renderConditions() {
    const element = $('#conditions-list');
    if (!element) return;

    const conditions = character.conditions ?? [];

    if (!conditions.length) {
        renderEmpty(element);
        return;
    }

    element.innerHTML = conditions.map(condition => `
    <li>${escapeHTML(
        typeof condition === 'string'
            ? condition
            : condition.name
    )}</li>
  `).join('');
}

/* ==========================================
   BIOGRAFIA
========================================== */

function renderBiography() {
    setText('#sheet-biography', character.biography);
}

/* ==========================================
   ATRIBUTOS
========================================== */

function renderAttributes() {
    const attributes = character.attributes ?? {};

    const values = {
        for: attributes.for ?? 0,
        car: attributes.car ?? 0,
        agi: attributes.agi ?? 0,
        vig: attributes.vig ?? 0,
        int: attributes.int ?? 0,
        san: attributes.san ?? 0
    };

    Object.entries(values).forEach(([key, value]) => {
        setText(`#attribute-${key}`, value);
    });

    const total = attributes.total ??
        Object.values(values).reduce((sum, value) => sum + Number(value), 0);

    setText('#attributes-total', total);
}

/* ==========================================
   RECURSOS
========================================== */

function initializeResources() {
    const attributes = character.attributes ?? {};
    const characterResources = character.resources ?? {};

    const health = characterResources.health ?? {};
    const sanity = characterResources.sanity ?? {};

    const healthMax = Number(health.maximum ?? health.initial ?? 18);
    const sanityMax = Number(sanity.maximum ?? sanity.initial ?? 5);

    resources = {
        health: {
            current: Number(health.initial ?? health.maximum ?? 18),
            max: healthMax
        },

        sanity: {
            current: Number(sanity.initial ?? sanity.maximum ?? 5),
            max: sanityMax
        },

        energy: {
            current: 5 + (Number(attributes.for) * 5),
            max: 5 + (Number(attributes.for) * 5)
        },

        breath: {
            current: 3 + (Number(attributes.agi) * 3),
            max: 3 + (Number(attributes.agi) * 3)
        }
    };

    renderAttributes();
}

/* ==========================================
   SALVAR E RESTAURAR RECURSOS
========================================== */

function getStorageKey() {
    return `limiar_resources_${character.id}`;
}

function saveResources() {
    localStorage.setItem(
        getStorageKey(),
        JSON.stringify(resources)
    );
}

function restoreResources() {
    const saved = localStorage.getItem(getStorageKey());

    if (!saved) return;

    try {
        const parsed = JSON.parse(saved);

        Object.keys(resources).forEach(key => {
            if (parsed[key]) {
                resources[key].current = Math.min(
                    resources[key].max,
                    Math.max(0, Number(parsed[key].current))
                );
            }
        });
    } catch (error) {
        console.error('Erro ao restaurar recursos:', error);
    }
}

/* ==========================================
   ATUALIZAR RECURSOS NA TELA
========================================== */

function updateResources() {
    Object.entries(resources).forEach(([name, resource]) => {
        setText(`#${name}-current`, resource.current);
        setText(`#${name}-maximum`, resource.max);

        const bar = $(`#${name}-bar`);

        if (bar) {
            const percentage = resource.max > 0
                ? (resource.current / resource.max) * 100
                : 0;

            bar.style.width = `${percentage}%`;
        }
    });

    saveResources();
    checkBreath();
}

/* ==========================================
   CONTROLES DOS RECURSOS
========================================== */

document.querySelectorAll('[data-resource]').forEach(button => {
    button.addEventListener('click', () => {
        const resourceName = button.dataset.resource;
        const amount = Number(button.dataset.change);

        const resource = resources[resourceName];

        if (!resource || !Number.isFinite(amount)) return;

        resource.current = Math.min(
            resource.max,
            Math.max(0, resource.current + amount)
        );

        updateResources();
    });
});

/* ==========================================
   ALERTA DE FÔLEGO
========================================== */

function checkBreath() {
    const warning = $('.breath-warning');
    const breath = resources.breath;

    if (!warning || !breath) return;

    if (breath.current === 0) {
        warning.style.borderColor = 'rgba(189, 57, 57, 0.5)';
        warning.style.background = 'rgba(189, 57, 57, 0.08)';
    } else {
        warning.style.borderColor = '';
        warning.style.background = '';
    }
}

/* ==========================================
   SAIR DA FICHA
========================================== */

const logoutButton = $('#logout-button');

if (logoutButton) {
    logoutButton.addEventListener('click', () => {
        sessionStorage.removeItem('limiar_character_id');
        window.location.href = './index.html';
    });
}

/* ==========================================
   INICIALIZAÇÃO
========================================== */

await loadCharacter();

