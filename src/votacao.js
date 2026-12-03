
const CHARACTERS = [
    "gabriel",
    "helena",
    "lucas",
    "rafael",
    "beatriz",
    "caio",
    "miguel",
    "laura",
    "andre",
    "marina"
];

const PLAYERS = [
    "Rodrigo",
    "Ryhan",
    "Gabriel",
    "Malu",
    "Pedro",
    "Maikon"
];

const STORAGE_KEY = "limiar_voting_v1";

const grid = document.getElementById("characters-grid");
const characterCount = document.getElementById("character-count");
const continueButton = document.getElementById("continue-button");

const playerSelect = document.getElementById("player-select");
const selectedDisplay = document.getElementById("selected-character-display");
const submitVoteButton = document.getElementById("submit-vote");
const voteMessage = document.getElementById("vote-message");
const voteProgress = document.getElementById("vote-progress");
const votesList = document.getElementById("votes-list");

const concludeButton = document.getElementById("conclude-voting");
const concludeMessage = document.getElementById("conclude-message");

const masterSection = document.getElementById("master-section");
const masterAssignments = document.getElementById("master-assignments");
const confirmAssignmentsButton = document.getElementById("confirm-assignments");
const assignmentMessage = document.getElementById("assignment-message");

const finalSection = document.getElementById("final-section");
const finalAssignments = document.getElementById("final-assignments");

let characters = [];
let selectedCharacterId = null;

let votingData = {
    votes: {},
    assignments: {},
    votingFinished: false,
    assignmentsFinished: false
};

// ----------------------------------------
// UTILITÁRIOS
// ----------------------------------------

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, (character) => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(votingData));
}

function loadSavedData() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

        if (saved && typeof saved === "object") {
            votingData = {
                votes: saved.votes || {},
                assignments: saved.assignments || {},
                votingFinished: saved.votingFinished || false,
                assignmentsFinished: saved.assignmentsFinished || false
            };
        }
    } catch (error) {
        console.error("Erro ao recuperar votação:", error);
    }
}

function getCharacter(characterId) {
    return characters.find((character) => character.id === characterId);
}

function getCharacterName(characterId) {
    return getCharacter(characterId)?.name || "Personagem não encontrado";
}

function getCharacterImage(character) {
    const path = character?.images?.token;

    if (!path) return "";

    return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, "")}`;
}

// ----------------------------------------
// CARREGAR PERSONAGENS
// ----------------------------------------

async function loadCharacters() {
    try {
        const results = await Promise.all(
            CHARACTERS.map(async (filename) => {
                const response = await fetch(
                    `${import.meta.env.BASE_URL}data/characters/${filename}.json`
                );

                if (!response.ok) {
                    throw new Error(`Falha ao carregar ${filename}.json`);
                }

                return response.json();
            })
        );

        characters = results;

        renderCharacters();
        populatePlayers();
        refreshVotingInterface();

    } catch (error) {
        console.error(error);

        grid.innerHTML = `
            <p class="error-message">
                NÃO FOI POSSÍVEL CARREGAR OS PERSONAGENS.
                VERIFIQUE OS ARQUIVOS JSON.
            </p>
        `;
    }
}

// ----------------------------------------
// CARDS DOS PERSONAGENS
// ----------------------------------------

function renderCharacters() {
    grid.innerHTML = "";

    characterCount.textContent = `${characters.length} REGISTROS`;

    characters.forEach((character) => {
        const card = document.createElement("article");

        card.className = "character-card";
        card.dataset.id = character.id;

        const imageUrl = getCharacterImage(character);
        const course = character.identity?.course || "Não informado";
        const university = character.identity?.university || "";
        const archetype = character.identity?.archetype || "Sem arquétipo";
        const role = character.identity?.role || "";
        const summary = character.personality?.summary ||
            "Nenhuma descrição disponível.";

        const traits = Array.isArray(character.personality?.traits)
            ? character.personality.traits
            : [];

        card.innerHTML = `
            <div class="character-card-top">
                <span class="character-record">
                    ${escapeHTML(character.id || "REGISTRO")}
                </span>

                <span class="character-age">
                    ${escapeHTML(character.age || "?")} ANOS
                </span>
            </div>

            <div class="character-image">
                ${
                    imageUrl
                        ? `<img src="${imageUrl}" alt="${escapeHTML(character.name)}" loading="lazy">`
                        : `<div class="image-placeholder">?</div>`
                }
            </div>

            <div class="character-info">
                <span class="character-archetype">
                    ${escapeHTML(archetype)}
                </span>

                <h3>${escapeHTML(character.name)}</h3>

                <p class="character-course">
                    ${escapeHTML(course)}${university ? ` · ${escapeHTML(university)}` : ""}
                </p>

                <p class="character-role">
                    ${escapeHTML(role)}
                </p>

                <p class="character-summary">
                    ${escapeHTML(summary)}
                </p>

                <div class="character-traits">
                    ${traits.map((trait) => `<span>${escapeHTML(trait)}</span>`).join("")}
                </div>
            </div>

            <div class="character-card-actions">
                <button class="character-expand" type="button">
                    <span>VER PERSONAGEM</span>
                    <span class="expand-icon">+</span>
                </button>

                <button class="choose-character" type="button">
                    ESCOLHER PERSONAGEM
                </button>
            </div>
        `;

        const expandButton = card.querySelector(".character-expand");
        const chooseButton = card.querySelector(".choose-character");

        expandButton.addEventListener("click", () => {
            const expanded = card.classList.toggle("expanded");

            expandButton.querySelector("span:first-child").textContent =
                expanded ? "RECOLHER" : "VER PERSONAGEM";

            expandButton.querySelector(".expand-icon").textContent =
                expanded ? "−" : "+";
        });

        chooseButton.addEventListener("click", () => {
            if (votingData.votingFinished) return;

            selectCharacter(character.id);

            document.getElementById("voting-section").scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        });

        grid.appendChild(card);
    });

    updateSelectedCard();
}

function selectCharacter(characterId) {
    if (votingData.votingFinished) return;

    selectedCharacterId = characterId;

    const character = getCharacter(characterId);

    selectedDisplay.textContent = character
        ? character.name.toUpperCase()
        : "NENHUM PERSONAGEM SELECIONADO";

    updateSelectedCard();
    updateSubmitButton();
}

function updateSelectedCard() {
    document.querySelectorAll(".character-card").forEach((card) => {
        card.classList.toggle(
            "selected",
            card.dataset.id === selectedCharacterId
        );
    });
}

// ----------------------------------------
// JOGADORES E VOTOS
// ----------------------------------------

function populatePlayers() {
    playerSelect.innerHTML = `
        <option value="">Selecione seu nome</option>
        ${PLAYERS.map((player) => `
            <option value="${escapeHTML(player)}">${escapeHTML(player)}</option>
        `).join("")}
    `;
}

playerSelect.addEventListener("change", () => {
    selectedCharacterId = null;

    selectedDisplay.textContent = "NENHUM PERSONAGEM SELECIONADO";

    const player = playerSelect.value;

    if (player && votingData.votes[player]) {
        voteMessage.textContent = "Este jogador já registrou seu voto.";
    } else {
        voteMessage.textContent = "";
    }

    updateSelectedCard();
    updateSubmitButton();
});

function updateSubmitButton() {
    const player = playerSelect.value;
    const alreadyVoted = player && votingData.votes[player];

    submitVoteButton.disabled =
        !player ||
        !selectedCharacterId ||
        Boolean(alreadyVoted) ||
        votingData.votingFinished;
}

submitVoteButton.addEventListener("click", () => {
    const player = playerSelect.value;

    if (!player || !selectedCharacterId) {
        voteMessage.textContent = "Selecione seu nome e um personagem.";
        return;
    }

    if (votingData.votes[player]) {
        voteMessage.textContent = "Este jogador já votou.";
        return;
    }

    votingData.votes[player] = selectedCharacterId;

    saveData();

    voteMessage.textContent = `Voto de ${player} registrado com sucesso.`;

    selectedCharacterId = null;
    selectedDisplay.textContent = "NENHUM PERSONAGEM SELECIONADO";

    renderVotes();
    updateSubmitButton();
    updateSelectedCard();
    updateVotingProgress();

    const nextPlayer = PLAYERS.find((name) => !votingData.votes[name]);

    if (nextPlayer) {
        playerSelect.value = nextPlayer;
    } else {
        playerSelect.value = "";
        voteMessage.textContent = "Todos os jogadores já votaram!";
    }

    updateSubmitButton();
});

// ----------------------------------------
// LISTA DE VOTOS
// ----------------------------------------

function renderVotes() {
    const votedPlayers = PLAYERS.filter((player) => votingData.votes[player]);

    if (votedPlayers.length === 0) {
        votesList.innerHTML = `
            <p class="empty-message">Nenhum voto registrado ainda.</p>
        `;
        return;
    }

    votesList.innerHTML = votedPlayers.map((player) => `
        <div class="vote-item">
            <span class="vote-player">${escapeHTML(player)}</span>
            <span class="vote-character">
                ${escapeHTML(getCharacterName(votingData.votes[player]))}
            </span>
            <span class="vote-status">REGISTRADO</span>
        </div>
    `).join("");
}

function updateVotingProgress() {
    const totalVotes = PLAYERS.filter(
        (player) => votingData.votes[player]
    ).length;

    voteProgress.textContent = `${totalVotes} / ${PLAYERS.length} VOTOS`;

    const allVoted = totalVotes === PLAYERS.length;

    concludeButton.disabled = !allVoted || votingData.votingFinished;

    concludeMessage.textContent = votingData.votingFinished
        ? "VOTAÇÃO CONCLUÍDA."
        : allVoted
            ? "Todos votaram. O mestre já pode concluir."
            : "É necessário registrar os seis votos.";
}

function refreshVotingInterface() {
    renderVotes();
    updateVotingProgress();
    updateSubmitButton();

    if (votingData.votingFinished) {
        showMasterPanel();
    }

    if (votingData.assignmentsFinished) {
        showFinalResult();
    }
}

// ----------------------------------------
// BOTÃO IR PARA VOTAÇÃO
// ----------------------------------------

continueButton.disabled = false;

continueButton.addEventListener("click", () => {
    document.getElementById("voting-section").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
});

// ----------------------------------------
// CONCLUSÃO DA VOTAÇÃO
// ----------------------------------------

concludeButton.addEventListener("click", () => {
    const allVoted = PLAYERS.every(
        (player) => votingData.votes[player]
    );

    if (!allVoted) return;

    const confirmed = confirm(
        "Deseja concluir a votação? Depois disso, os votos não poderão ser alterados."
    );

    if (!confirmed) return;

    votingData.votingFinished = true;

    saveData();

    playerSelect.disabled = true;
    submitVoteButton.disabled = true;

    document.querySelectorAll(".choose-character").forEach((button) => {
        button.disabled = true;
    });

    showMasterPanel();

    masterSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
});

// ----------------------------------------
// PAINEL DO MESTRE
// ----------------------------------------

function showMasterPanel() {
    masterSection.classList.remove("hidden");

    renderMasterAssignments();

    concludeButton.disabled = true;
    concludeMessage.textContent = "VOTAÇÃO CONCLUÍDA.";
}

function renderMasterAssignments() {
    const usedCharacters = new Set();

    masterAssignments.innerHTML = PLAYERS.map((player) => {
        const votedId = votingData.votes[player];

        let assignedId = votingData.assignments[player] || votedId;

        // Se dois jogadores escolheram o mesmo personagem,
        // somente o primeiro recebe essa escolha automaticamente.
        if (usedCharacters.has(assignedId)) {
            assignedId = "";
        }

        if (assignedId) {
            usedCharacters.add(assignedId);
        }

        votingData.assignments[player] = assignedId;

        return `
            <div class="assignment-row">
                <div class="assignment-player">
                    <strong>${escapeHTML(player)}</strong>
                    <span>VOTOU EM: ${escapeHTML(getCharacterName(votedId))}</span>
                </div>

                <div class="assignment-select-wrap">
                    <label for="assignment-${PLAYERS.indexOf(player)}">
                        PERSONAGEM DEFINITIVO
                    </label>

                    <select
                        id="assignment-${PLAYERS.indexOf(player)}"
                        class="assignment-select"
                        data-player="${escapeHTML(player)}"
                    >
                        <option value="">Escolha o personagem</option>

                        ${characters.map((character) => `
                            <option
                                value="${escapeHTML(character.id)}"
                                ${assignedId === character.id ? "selected" : ""}
                            >
                                ${escapeHTML(character.name)}
                            </option>
                        `).join("")}
                    </select>
                </div>
            </div>
        `;
    }).join("");

    masterAssignments
        .querySelectorAll(".assignment-select")
        .forEach((select) => {
            select.addEventListener("change", () => {
                const player = select.dataset.player;

                votingData.assignments[player] = select.value;

                saveData();
                assignmentMessage.textContent = "";
            });
        });

    saveData();
}

confirmAssignmentsButton.addEventListener("click", () => {
    const assignments = {};

    masterAssignments
        .querySelectorAll(".assignment-select")
        .forEach((select) => {
            assignments[select.dataset.player] = select.value;
        });

    const missingPlayers = PLAYERS.filter(
        (player) => !assignments[player]
    );

    if (missingPlayers.length > 0) {
        assignmentMessage.textContent =
            "Defina um personagem para todos os seis jogadores.";
        return;
    }

    const assignedCharacters = Object.values(assignments);

    if (new Set(assignedCharacters).size !== assignedCharacters.length) {
        assignmentMessage.textContent =
            "Cada jogador precisa receber um personagem diferente.";
        return;
    }

    const confirmed = confirm(
        "Confirmar a distribuição definitiva dos personagens?"
    );

    if (!confirmed) return;

    votingData.assignments = assignments;
    votingData.assignmentsFinished = true;

    saveData();

    showFinalResult();

    finalSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
});

// ----------------------------------------
// RESULTADO FINAL
// ----------------------------------------

function showFinalResult() {
    finalSection.classList.remove("hidden");

    finalAssignments.innerHTML = PLAYERS.map((player) => {
        const characterId = votingData.assignments[player];
        const character = getCharacter(characterId);

        const imageUrl = getCharacterImage(character);

        return `
            <div class="final-assignment-card">
                ${
                    imageUrl
                        ? `<img src="${imageUrl}" alt="${escapeHTML(character?.name || "")}">`
                        : ""
                }

                <div>
                    <span>JOGADOR</span>
                    <strong>${escapeHTML(player)}</strong>

                    <span>PERSONAGEM</span>
                    <strong>${escapeHTML(character?.name || "Não definido")}</strong>
                </div>
            </div>
        `;
    }).join("");

    masterSection.classList.add("hidden");
}

// ----------------------------------------
// INICIALIZAÇÃO
// ----------------------------------------

loadSavedData();
loadCharacters();
