// ==============================
// クイズモード
// ==============================

const QUIZ_JSON_PATH = "./genshin_characters_sorted_by_version.json";

let allCharacters = [];
let guessedCharacters = new Set();
let startTime = null;
let timerInterval = null;

const quizInput = document.querySelector("#quizInput");
const quizGrid = document.querySelector("#quizGrid");
const quizCount = document.querySelector("#quizCount");
const quizRemaining = document.querySelector("#quizRemaining");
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
    quizInput.value = "";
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

function renderQuizGrid() {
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
            
            if (guessedCharacters.has(character.name)) {
                tile.classList.add("guessed");
                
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
    
    quizCount.textContent = count;
    quizRemaining.textContent = remaining;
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
    
    // 名前またはひらがな読みで比較
    const matchedCharacter = allCharacters.find(char => {
        const nameMatch = char.name.toLowerCase() === input.toLowerCase();
        const hiraganaMatch = char.hiragana && char.hiragana.toLowerCase() === input.toLowerCase();
        return nameMatch || hiraganaMatch;
    });
    
    if (!matchedCharacter) {
        showMessage("❌ そのキャラクターはいません", "error");
        return;
    }
    
    if (guessedCharacters.has(matchedCharacter.name)) {
        showMessage("⚠️ もう当ててます", "duplicate");
        return;
    }
    
    guessedCharacters.add(matchedCharacter.name);
    showMessage("✅ 正解！", "success");
    renderQuizGrid();
    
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
                <button class="btn-primary" onclick="location.reload()">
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
    
    // 未当てのキャラを表示
    allCharacters.forEach(character => {
        if (!guessedCharacters.has(character.name)) {
            guessedCharacters.add(character.name);
        }
    });
    
    renderQuizGrid();
    
    const finalTime = quizTimer.textContent;
    const count = guessedCharacters.size - (allCharacters.length - guessedCharacters.size);
    const actualCount = allCharacters.length - (allCharacters.length - guessedCharacters.size);
    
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
                    <button class="btn-primary" onclick="location.reload()">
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
        const response = await fetch(QUIZ_JSON_PATH);
        
        if (!response.ok) {
            throw new Error(`JSON読み込み失敗: ${response.status}`);
        }
        
        allCharacters = await response.json();
        updateStats();
        
    } catch (error) {
        console.error("クイズ初期化エラー:", error);
        quizGrid.innerHTML = `
            <div class="no-result">
                JSONを読み込めませんでした。
            </div>
        `;
    }
}


// ==============================
// 初期化
// ==============================

initQuiz();
