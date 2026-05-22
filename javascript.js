document.addEventListener("DOMContentLoaded", () => {

    // symboly pro hraní pexesa
    const cardSymbols = ['🚀', '🚀', '🧑‍🚀', '🧑‍🚀', '👽', '👽', '🪐', '🪐', '⭐', '⭐', '🌙', '🌙', '🛸', '🛸', '☄️', '☄️'];

    let flippedCards = [];
    let matchedPairs = 0;
    let moves = 0;
    let mistakes = 0;
    let lockBoard = false;

    // Časomíra a nastavení obtížnosti
    let timerInterval = null;
    let secondsElapsed = 0;
    let secondsRemaining = 0;
    let timeLimitSetting = 0;
    let isTimerRunning = false;

    // DOM Prvky z tvého HTML
    const playerForm = document.getElementById("player-form");
    const usernameInput = document.getElementById("username");
    const errorMessage = document.getElementById("error-message");
    const setupSection = document.getElementById("setup-section");
    const gameSection = document.getElementById("game-section");
    const currentPlayerSpan = document.getElementById("current-player");
    const scoreCounter = document.getElementById("score-counter");
    const gameBoard = document.getElementById("game-board");
    const resetButton = document.getElementById("reset-button");
    const gameInfo = document.getElementById("game-info");

    // DYNAMICKÉ VLOŽENÍ VÝBĚRU OBTÍŽNOSTI DO FORMULÁŘE (před tlačítko)
    let difficultySelect = null;
    if (playerForm) {
        const submitButton = playerForm.querySelector("button[type='submit']");
        const diffParagraph = document.createElement("p");
        diffParagraph.innerHTML = `
            <label for="difficulty-select">Obtížnost mise:</label>
            <select id="difficulty-select" style="margin-left: 10px; padding: 5px;">
                <option value="0">Nekonečný kyslík (Bez limitu)</option>
                <option value="60">Mise Měsíc (60 sekund)</option>
                <option value="30">Černá Mars (30 sekund)</option>
                <option value="20">Černá díra (20 sekund)</option>
            </select>
        `;
        playerForm.insertBefore(diffParagraph, submitButton);
        difficultySelect = document.getElementById("difficulty-select");
    }

    // DYNAMICKÉ VLOŽENÍ ČASU DO HERNÍHO PANELU
    let timeCounter = null;
    if (gameInfo && resetButton) {
        const timeParagraph = document.createElement("p");
        timeParagraph.innerHTML = 'Čas: <span id="time-counter">0</span>s';
        gameInfo.insertBefore(timeParagraph, resetButton);
        timeCounter = document.getElementById("time-counter");
    }

    // 1. Validace vstupu a spuštění hry
    playerForm.addEventListener("submit", (e) => {
        e.preventDefault();
        errorMessage.textContent = "";
        const username = usernameInput.value.trim();

        try {
            if (username === "" || username.length < 2 || username.length > 15) {
                throw  new Error("Jméno nesplňuje požadavky (2-15 znaků)!");
            }

            // Uložení zvolené obtížnosti
            timeLimitSetting = parseInt(difficultySelect.value);

            currentPlayerSpan.textContent = username;
            setupSection.classList.add("hidden");
            gameSection.classList.remove("hidden");
            initGame();

        } catch (error) {
            errorMessage.textContent = `Chyba: ${error.message}`;
        } finally {
            console.log("Validace jména dokončena.");
        }
    });

    // Spuštění a správa časomíry (univerzální pro odpočet i přičítání)
    function startTimer() {
        if (isTimerRunning) return;
        isTimerRunning = true;

        timerInterval = setInterval(() => {
            if (timeLimitSetting > 0) {
                // REŽIM S LIMITEM (Odpočítávání dolů)
                secondsRemaining--;
                if (timeCounter) timeCounter.textContent = secondsRemaining;

                if (secondsRemaining <= 0) {
                    stopTimer();
                    lockBoard = true;
                    setTimeout(() => {
                        alert("💥 Kyslík došel! Vesmírná mise selhala!💥");
                        initGame();
                    }, 100);
                }
            } else {
                // REŽIM BEZ LIMITU (Počítání nahoru)
                secondsElapsed++;
                if (timeCounter) timeCounter.textContent = secondsElapsed;
            }
        }, 1000);
    }

    function stopTimer() {
        clearInterval(timerInterval);
        isTimerRunning = false;
    }

    // 2. Inicializace a restart hry
    function initGame() {
        gameBoard.innerHTML = "";
        flippedCards = [];
        matchedPairs = 0;
        moves = 0;
        mistakes = 0;
        lockBoard = false;
        scoreCounter.textContent = moves;

        stopTimer();

        // Nastavení výchozí hodnoty času na displeji podle vybrané obtížnosti
        if (timeLimitSetting > 0) {
            secondsRemaining = timeLimitSetting;
            if (timeCounter) timeCounter.textContent = secondsRemaining;
        } else {
            secondsElapsed = 0;
            if (timeCounter) timeCounter.textContent = secondsElapsed;
        }

        // Zamíchání pole karet (Fisher-Yates)
        const shuffledSymbols = [...cardSymbols];
        for (let i = shuffledSymbols.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffledSymbols[i], shuffledSymbols[j]] = [shuffledSymbols[j], shuffledSymbols[i]];
        }

        // Generování karet do plochy
        shuffledSymbols.forEach((symbol) => {
            const card = document.createElement("div");
            card.classList.add("card");
            card.dataset.symbol = symbol;
            card.textContent = symbol;
            card.addEventListener("click", flipCard);
            gameBoard.appendChild(card);
        });
    }

    // 3. Logika otočení karty
    function flipCard() {
        if (lockBoard) return;
        if (this.classList.contains("matched")) return;
        if (this === flippedCards[0]) return;

        if (!isTimerRunning) {
            startTimer();
        }

        this.classList.add("flipped");
        flippedCards.push(this);

        if (flippedCards.length === 2) {
            moves++;
            scoreCounter.textContent = moves;
            lockBoard = true;
            checkMatch();
        }
    }

    // 4. Kontrola shody dvojice
    function checkMatch() {
        const [card1, card2] = flippedCards;
        const isMatch = card1.dataset.symbol === card2.dataset.symbol;

        if (isMatch) {
            disableCards();
        } else {
            mistakes++;
            unflipCards();
        }
    }

    // Shoda nalezena
    function disableCards() {
        flippedCards[0].classList.add("matched");
        flippedCards[1].classList.add("matched");

        matchedPairs++;
        flippedCards = [];
        lockBoard = false;

        // Výhra (všech 8 dvojic nalezeno)
        if (matchedPairs === cardSymbols.length / 2) {
            stopTimer();

            const idealMoves = cardSymbols.length / 2;
            const accuracy = Math.round((idealMoves / moves) * 100);

            // FUNKCE 2: Výpočet vesmírné hodnosti podle přesnosti
            let rank = "";
            if (accuracy >= 80) {
                rank = "Hvězdný admirál 🌌";
            } else if (accuracy >= 50) {
                rank = "Mezigalaktický generál 🌟";
            } else {
                rank = "Vesmírný pilot 🚀";
            }

            // Výpočet finálního času, který hráč potřeboval k dohrání
            const finalTime = timeLimitSetting > 0 ? (timeLimitSetting - secondsRemaining) : secondsElapsed;

            setTimeout(() => {
                alert(`Vesmírná mise úspěšně splněna! 🛸\n\n⏱ Doba letu: ${finalTime} sekund\n🔢 Celkem tahů: ${moves}\n❌ Počet chyb: ${mistakes}\n🎯 Přesnost střelby: ${accuracy}%\n🎖 Získaná hodnost: ${rank}`);
            }, 500);
        }
    }

    // Shoda nenalezena -> červené pozadí a otočit zpět
    function unflipCards() {
        const [card1, card2] = flippedCards;

        card1.classList.add("incorrect");
        card2.classList.add("incorrect");

        setTimeout(() => {
            card1.classList.remove("flipped", "incorrect");
            card2.classList.remove("flipped", "incorrect");

            flippedCards = [];
            lockBoard = false;
        }, 1000);
    }

    resetButton.addEventListener("click", initGame);
});
