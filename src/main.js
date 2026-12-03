
import './style.css';

/* ==========================================
   O LIMIAR — CENTRAL DE ACESSO
========================================== */

/* ARQUIVOS DOS PERSONAGENS */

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

/* ==========================================
   SENHAS DOS JOGADORES
========================================== */

const TEMPORARY_PASSWORDS = {
  char_001: 'elo',
  char_002: 'entrelinhas',
  char_003: 'logica',
  char_004: 'escudo',
  char_005: 'registro',
  char_006: 'mascara',
  char_007: 'silencio',
  char_008: 'intensidade',
  char_009: 'cetico',
  char_010: 'cuidar'
};

/* ==========================================
   ACESSO DO MESTRE
========================================== */

const MASTER_PASSWORD = 'LIMIAR-DANIEL-1996';
const MASTER_PAGE = './mestre.html';

/* ==========================================
   ELEMENTOS — JOGADORES
========================================== */

const accessForm = document.querySelector('#access-form');
const characterSelect = document.querySelector('#character');
const passwordInput = document.querySelector('#password');
const accessMessage = document.querySelector('#access-message');

const stageTitle = document.querySelector('#stage-title');
const stageNumber = document.querySelector('#stage-number');
const stageDescription = document.querySelector('#stage-description');

/* ==========================================
   ELEMENTOS — MESTRE
========================================== */

const masterAccessForm = document.querySelector('#master-access-form');
const masterPasswordInput = document.querySelector('#master-password');
const masterAccessMessage = document.querySelector('#master-access-message');

/* ==========================================
   MENSAGENS
========================================== */

function showMessage(message, type = 'error') {
  if (!accessMessage) return;

  accessMessage.textContent = message;
  accessMessage.className = `access-message ${type}`;
}

function clearMessage() {
  if (!accessMessage) return;

  accessMessage.textContent = '';
  accessMessage.className = 'access-message';
}

function showMasterMessage(message, type = 'error') {
  if (!masterAccessMessage) return;

  masterAccessMessage.textContent = message;
  masterAccessMessage.className = `access-message ${type}`;
}

function clearMasterMessage() {
  if (!masterAccessMessage) return;

  masterAccessMessage.textContent = '';
  masterAccessMessage.className = 'access-message';
}

/* ==========================================
   SELEÇÃO DE PERSONAGEM
========================================== */

function updateCharacterSelection() {
  const characterId = characterSelect?.value;

  if (!characterId) {
    if (stageTitle) {
      stageTitle.textContent = 'IDENTIDADE NÃO SELECIONADA';
    }

    if (stageNumber) {
      stageNumber.textContent = 'REGISTRO Nº ---';
    }

    if (stageDescription) {
      stageDescription.textContent =
        'AGUARDANDO IDENTIFICAÇÃO DO PERSONAGEM';
    }

    return;
  }

  const option = characterSelect.selectedOptions[0];
  const characterName = option?.textContent?.trim();

  if (stageTitle) {
    stageTitle.textContent = characterName || 'PERSONAGEM';
  }

  if (stageNumber) {
    stageNumber.textContent =
      `REGISTRO Nº ${characterId.replace('char_', '')}`;
  }

  if (stageDescription) {
    stageDescription.textContent =
      'IDENTIDADE PROTEGIDA — AUTENTICAÇÃO NECESSÁRIA';
  }
}

/* ==========================================
   VERIFICAÇÃO DOS DADOS
========================================== */

async function verifyCharacterData(characterId) {
  const filename = CHARACTER_FILES[characterId];

  if (!filename) {
    throw new Error('Personagem não encontrado.');
  }

  const response = await fetch(
    `${import.meta.env.BASE_URL}data/characters/${filename}`
  );

  if (!response.ok) {
    throw new Error('Não foi possível acessar os dados do personagem.');
  }

  return response.json();
}

/* ==========================================
   AUTENTICAÇÃO DOS JOGADORES
========================================== */

async function authenticateCharacter(event) {
  event.preventDefault();

  clearMessage();

  const characterId = characterSelect?.value;
  const password = passwordInput?.value.trim();

  if (!characterId) {
    showMessage('Selecione seu personagem para continuar.');
    characterSelect?.focus();
    return;
  }

  if (!password) {
    showMessage('Digite sua senha de acesso.');
    passwordInput?.focus();
    return;
  }

  const expectedPassword = TEMPORARY_PASSWORDS[characterId];

  if (!expectedPassword) {
    showMessage('O acesso deste personagem ainda não foi configurado.');
    return;
  }

  if (password !== expectedPassword) {
    showMessage('Senha incorreta. Verifique suas credenciais.');

    passwordInput.value = '';
    passwordInput.focus();

    return;
  }

  const submitButton = accessForm?.querySelector(
    'button[type="submit"]'
  );

  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = 'VERIFICANDO...';
  }

  try {
    await verifyCharacterData(characterId);

    /* REGISTRA O ACESSO DO JOGADOR */

    sessionStorage.setItem(
      'limiar_character_id',
      characterId
    );

    /* REMOVE EVENTUAL ACESSO ANTERIOR DO MESTRE */

    sessionStorage.removeItem('limiar_master_access');

    window.location.href = './ficha.html';

  } catch (error) {
    console.error('[O LIMIAR]', error);

    showMessage(
      'Não foi possível carregar seu personagem. Tente novamente.'
    );

    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = 'ACESSAR MEU REGISTRO';
    }
  }
}

/* ==========================================
   AUTENTICAÇÃO DO MESTRE
========================================== */

function authenticateMaster(event) {
  event.preventDefault();

  clearMasterMessage();

  const password = masterPasswordInput?.value.trim();

  if (!password) {
    showMasterMessage('Informe a senha de autorização.');
    masterPasswordInput?.focus();
    return;
  }

  if (password !== MASTER_PASSWORD) {
    showMasterMessage('Código de autorização inválido.');

    masterPasswordInput.value = '';
    masterPasswordInput.focus();

    return;
  }

  /* REGISTRA O ACESSO DO MESTRE */

  sessionStorage.setItem(
    'limiar_master_access',
    'true'
  );

  /* REMOVE ACESSO DE JOGADOR */

  sessionStorage.removeItem('limiar_character_id');

  window.location.href = MASTER_PAGE;
}

/* ==========================================
   EVENTOS — JOGADORES
========================================== */

if (characterSelect) {
  characterSelect.addEventListener(
    'change',
    updateCharacterSelection
  );
}

if (accessForm) {
  accessForm.addEventListener(
    'submit',
    authenticateCharacter
  );
}

if (passwordInput) {
  passwordInput.addEventListener(
    'input',
    clearMessage
  );
}

/* ==========================================
   EVENTOS — MESTRE
========================================== */

if (masterAccessForm) {
  masterAccessForm.addEventListener(
    'submit',
    authenticateMaster
  );
}

if (masterPasswordInput) {
  masterPasswordInput.addEventListener(
    'input',
    clearMasterMessage
  );
}

/* ==========================================
   INICIALIZAÇÃO
========================================== */

updateCharacterSelection();
