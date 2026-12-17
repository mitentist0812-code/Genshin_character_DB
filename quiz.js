// ==============================
// クイズモード
// ==============================

const QUIZ_JSON_PATH = "./genshin_characters_sorted_by_version.json";
const QUIZ_NAME_CSV_PATH = "./name.csv";

let allCharacters = [];
let alternateAnswers = new Map();
let guessedCharacters = new Set();
let specialGuesses = new Set();
let specialAnimations = new Set();
let startTime = null;
let timerInterval = null;

const quizInput = document.querySelector("#quizInput");
const quizGrid = document.querySelector("#quizGrid");
const quizCount = document.querySelector("#quizCount");
const quizRemaining = document.querySelector("#quizRemaining");
const quizSpecialCountItem = document.querySelector("#quizSpecialCountItem");
const quizSpecialCount = document.querySelector("#quizSpecialCount");
const quizTimer = document.querySelector("#quizTimer");
const quizMessage = document.querySelector("#quizMessage");
const quizMode = document.querySelector("#quizMode");
const searchMode = document.querySelector("#searchMode");
const quizGiveUp = document.querySelector("#quizGiveUp");


// ==============================
// モード切り替え
// ==============================

document.querySelectorAll(".mode-button").forEach(button => {
    button.addEventListener("click", () => {
        const mode = button.dataset.mode;
        const switchingFromQuiz =
            mode !== "quiz" &&
            !quizMode.classList.contains("hidden");

        if (switchingFromQuiz &&
            !confirm("クイズを中断して検索モードに切り替えますか？\n回答内容は失われます。")) {
            return;
        }

        document.querySelectorAll(".mode-button").forEach(b => b.classList.remove("active"));
        button.classList.add("active");
        
        if (mode === "quiz") {
            searchMode.classList.add("hidden");
            quizMode.classList.remove("hidden");
            startQuiz();
        } else {
            quizMode.classList.add("hidden");
            searchMode.classList.remove("hidden");
            stopQuiz();
        }
    });
});


// ==============================
// クイズ開始
// ==============================

function startQuiz() {
    guessedCharacters.clear();
    specialGuesses.clear();
    specialAnimations.clear();
    quizInput.value = "";
    updateStats();
    quizMessage.textContent = "";
    quizMessage.className = "quiz-message";
    
    if (!startTime) {
        startTime = Date.now();
        timerInterval = setInterval(updateTimer, 100);
    }
    
    quizInput.focus();
    renderQuizGrid();
}


// ==============================
// クイズ停止
// ==============================

function stopQuiz() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    startTime = null;
}


// ==============================
// タイマー更新
// ==============================

function updateTimer() {
    if (!startTime) return;
    
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    
    quizTimer.textContent = 
        String(minutes).padStart(2, "0") + ":" + 
        String(seconds).padStart(2, "0");
}


// ==============================
// クイズグリッド表示（元素別）
// ==============================

function renderQuizGrid(showAll = false) {
    quizGrid.innerHTML = "";
    
    // 元素の順序
    const elementOrder = ["炎", "水", "雷", "氷", "岩", "風", "草"];
    
    // 元素ごとにキャラクターをグループ化
    const charactersByElement = {};
    elementOrder.forEach(element => {
        charactersByElement[element] = [];
    });
    
    allCharacters.forEach(character => {
        const element = character.element;
        if (charactersByElement[element]) {
            charactersByElement[element].push(character);
        }
    });
    
    // 元素ごとにセクションを作成
    elementOrder.forEach(element => {
        const characters = charactersByElement[element];
        
        if (characters.length === 0) return;
        
        // 元素セクションヘッダー
        const sectionHeader = document.createElement("div");
        sectionHeader.className = "quiz-section-header";
        sectionHeader.classList.add(`element-${element}`);
        sectionHeader.textContent = `${element} (${characters.length}人)`;
        quizGrid.appendChild(sectionHeader);
        
        // 元素セクションコンテナ
        const sectionContainer = document.createElement("div");
        sectionContainer.className = "quiz-section";
        
        // キャラクタータイル
        characters.forEach(character => {
            const tile = document.createElement("div");
            tile.className = "quiz-tile";
            tile.classList.add(`element-${element}`);
            
            if (guessedCharacters.has(character.name) || showAll) {
                tile.classList.add(
                    guessedCharacters.has(character.name) ? "guessed" : "failed"
                );
                if (specialGuesses.has(character.name)) {
                    tile.classList.add("special-answer");
                    if (specialAnimations.has(character.name)) {
                        tile.classList.add("special-answer-animate");
                    }
                }
                
                // 画像を表示
                const img = document.createElement("img");
                img.src = `./character/${character.name}.png`;
                img.alt = character.name;
                img.className = "quiz-tile-image";
                
                // 画像のエラーハンドリング
                img.onerror = () => {
                    img.style.display = "none";
                    tile.textContent = character.name;
                };
                
                tile.appendChild(img);

                if (specialGuesses.has(character.name)) {
                    const badge = document.createElement("span");
                    badge.className = "special-answer-badge";
                    badge.textContent = "別解";
                    tile.appendChild(badge);
                }
            } else {
                tile.textContent = "?";
            }
            
            sectionContainer.appendChild(tile);
        });
        
        quizGrid.appendChild(sectionContainer);
    });
    
    updateStats();
}


// ==============================
// 統計情報更新
// ==============================

function updateStats() {
    const count = guessedCharacters.size;
    const remaining = allCharacters.length - count;
    const specialCount = specialGuesses.size;
    
    quizCount.textContent = count;
    quizRemaining.textContent = remaining;
    quizSpecialCount.textContent = specialCount;
    quizSpecialCountItem.classList.toggle("hidden", specialCount === 0);
}


// ==============================
// キー入力（クイズ）
// ==============================

quizInput.addEventListener("keypress", (event) => {
    if (event.key !== "Enter") return;
    
    const input = quizInput.value.trim();
    quizInput.value = "";
    
    if (!input) {
        return;
    }
    
    const normalizedInput = normalizeAnswer(input);
    const standardMatch = allCharacters.find(char => {
        const standardAnswers = [char.name, char.hiragana].filter(Boolean);
        return standardAnswers.some(answer =>
            normalizeAnswer(answer) === normalizedInput
        );
    });

    const alternateMatch = standardMatch ? null : allCharacters.find(char => {
        const alternates = alternateAnswers.get(char.name) || [];
        return alternates.some(answer =>
            normalizeAnswer(answer) === normalizedInput
        );
    });
    const matchedCharacter = standardMatch || alternateMatch;
    const isSpecialAnswer = Boolean(alternateMatch);
    
    if (!matchedCharacter) {
        showMessage("❌ そのキャラクターはいません", "error");
        return;
    }
    
    if (guessedCharacters.has(matchedCharacter.name)) {
        showMessage("⚠️ もう当ててます", "duplicate");
        return;
    }
    
    guessedCharacters.add(matchedCharacter.name);
    if (isSpecialAnswer) {
        specialGuesses.add(matchedCharacter.name);
        specialAnimations.add(matchedCharacter.name);
        showMessage("✨ 本名・フルネーム正解！", "special");
    } else {
        showMessage("✅ 正解！", "success");
    }
    renderQuizGrid();
    specialAnimations.clear();
    
    if (guessedCharacters.size === allCharacters.length) {
        clearQuiz();
    }
    
    quizInput.focus();
});


// ==============================
// メッセージ表示
// ==============================

function showMessage(text, type) {
    quizMessage.textContent = text;
    quizMessage.className = `quiz-message ${type}`;
    
    setTimeout(() => {
        quizMessage.textContent = "";
        quizMessage.className = "quiz-message";
    }, 1500);
}


function normalizeAnswer(value) {
    return value
        .toLocaleLowerCase("ja-JP")
        .normalize("NFKC")
        .replace(/[\s・]/g, "")
        .replace(/[\u30a1-\u30fa]/g, char =>
            char === "ヴ"
                ? char
                : String.fromCharCode(char.charCodeAt(0) - 0x60)
        )
        .replace(/ゔ/g, "ヴ");
}


function parseCsv(text) {
    const rows = [];
    let row = [];
    let field = "";
    let quoted = false;

    for (let index = 0; index < text.length; index += 1) {
        const char = text[index];

        if (char === "\"") {
            if (quoted && text[index + 1] === "\"") {
                field += "\"";
                index += 1;
            } else {
                quoted = !quoted;
            }
        } else if (char === "," && !quoted) {
            row.push(field);
            field = "";
        } else if ((char === "\n" || char === "\r") && !quoted) {
            if (char === "\r" && text[index + 1] === "\n") {
                index += 1;
            }
            row.push(field);
            if (row.some(value => value !== "")) {
                rows.push(row);
            }
            row = [];
            field = "";
        } else {
            field += char;
        }
    }

    if (quoted) {
        throw new Error("CSVの引用符が閉じられていません。");
    }

    if (field !== "" || row.length > 0) {
        row.push(field);
        rows.push(row);
    }

    return rows;
}


function buildAlternateAnswers(csvText) {
    const [headers, ...rows] = parseCsv(csvText.replace(/^\uFEFF/, ""));
    const nameIndex = headers.indexOf("name");
    const fullNameIndex = headers.indexOf("fullname");
    const readingIndex = headers.indexOf("reading");

    if (nameIndex < 0 || fullNameIndex < 0) {
        throw new Error("name.csvにnameまたはfullname列がありません。");
    }

    const answers = new Map();
    rows.forEach(row => {
        const name = row[nameIndex]?.trim();
        if (!name) return;

        const values = [row[fullNameIndex], row[readingIndex]]
            .filter(answer => answer && normalizeAnswer(answer) !== normalizeAnswer(name));
        answers.set(name, values);
    });

    return answers;
}


// ==============================
// クイズクリア
// ==============================

function clearQuiz() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    
    const finalTime = quizTimer.textContent;
    const count = guessedCharacters.size;
    
    quizInput.disabled = true;
    
    // クリア画面を表示
    setTimeout(() => {
        showClearScreen(finalTime, count);
    }, 500);
}


// ==============================
// クリア画面表示
// ==============================

function showClearScreen(finalTime, count) {
    const totalCount = allCharacters.length;
    
    const clearScreen = document.createElement("div");
    clearScreen.className = "clear-screen";
    clearScreen.innerHTML = `
        <div class="clear-modal">
            <h2>🎉 クイズクリア！</h2>
            <div class="clear-stats">
                <p><strong>${count} / ${totalCount}</strong> キャラクター</p>
                <p>クリアタイム: <strong>${finalTime}</strong></p>
            </div>
            <div class="clear-actions">
                <button class="btn-primary" onclick="restartQuiz()">
                    もう一度プレイ
                </button>
                <button class="btn-secondary" onclick="copyResult('${finalTime}', ${count}, ${totalCount})">
                    結果をコピー
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(clearScreen);
}


// ==============================
// 結果をコピー
// ==============================

function copyResult(finalTime, count, totalCount) {
    const text = `🎉 原神キャラクター名当てクイズ
${count}/${totalCount} クリア
⏱️ ${finalTime}

https://[URL]`;
    
    navigator.clipboard.writeText(text).then(() => {
        alert("結果をコピーしました！");
    });
}


function restartQuiz() {
    document.querySelectorAll(".clear-screen").forEach(screen => screen.remove());
    quizInput.disabled = false;
    searchMode.classList.add("hidden");
    quizMode.classList.remove("hidden");
    document.querySelectorAll(".mode-button").forEach(button => {
        button.classList.toggle("active", button.dataset.mode === "quiz");
    });
    startTime = null;
    quizTimer.textContent = "00:00";
    startQuiz();
}


// ==============================
// ギブアップ
// ==============================

quizGiveUp.addEventListener("click", () => {
    if (!confirm("本当にギブアップしますか？")) return;
    
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    
    quizInput.disabled = true;
    
    const finalTime = quizTimer.textContent;
    const actualCount = guessedCharacters.size;

    renderQuizGrid(true);
    
    setTimeout(() => {
        const giveupScreen = document.createElement("div");
        giveupScreen.className = "clear-screen";
        giveupScreen.innerHTML = `
            <div class="clear-modal">
                <h2>😢 ギブアップ</h2>
                <div class="clear-stats">
                    <p><strong>${actualCount} / ${allCharacters.length}</strong> キャラクター</p>
                    <p>経過時間: <strong>${finalTime}</strong></p>
                </div>
                <div class="clear-actions">
                    <button class="btn-primary" onclick="restartQuiz()">
                        もう一度プレイ
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(giveupScreen);
    }, 500);
});


// ==============================
// JSON読み込み（クイズモード用）
// ==============================

async function initQuiz() {
    try {
        const [characterResponse, nameResponse] = await Promise.all([
            fetch(QUIZ_JSON_PATH),
            fetch(QUIZ_NAME_CSV_PATH)
        ]);
        
        if (!characterResponse.ok) {
            throw new Error(`JSON読み込み失敗: ${characterResponse.status}`);
        }
        if (!nameResponse.ok) {
            throw new Error(`別解CSV読み込み失敗: ${nameResponse.status}`);
        }

        allCharacters = await characterResponse.json();
        alternateAnswers = buildAlternateAnswers(await nameResponse.text());
        updateStats();
        
    } catch (error) {
        console.error("クイズ初期化エラー:", error);
        quizGrid.innerHTML = `
            <div class="no-result">
                クイズデータを読み込めませんでした。
            </div>
        `;
    }
}


// ==============================
// 初期化
// ==============================

initQuiz();
