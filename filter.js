
// ==============================
// 設定
// ==============================

const JSON_PATH = "./genshin_characters_sorted_by_version.json";
const NAME_CSV_PATH = "./name.csv";

const CHARACTER_IMAGE_DIR = "./character/";
const ELEMENT_IMAGE_DIR = "./element/";



// ==============================
// 選択肢
// ==============================

const ELEMENTS = [
    "炎",
    "水",
    "雷",
    "氷",
    "岩",
    "風",
    "草"
];

const WEAPONS = [
    "片手剣",
    "両手剣",
    "弓",
    "長柄武器",
    "法器"
];

const REGIONS = [
    "モンド",
    "璃月",
    "稲妻",
    "スメール",
    "フォンテーヌ",
    "ナタ",
    "ナド・クライ",
    "スネージナヤ"
];


// ==============================
// キャラクターデータ
// ==============================

let characters = [];
const characterAliases = new Map();
const characterSearchIndex = new Map();

let filterMode = "radio";


// ==============================
// 現在の絞り込み条件
//
// Setが空の場合
// → 条件なし
// → 全キャラクターを表示
// ==============================

const filters = {

    rank: new Set(),

    gender: new Set(),

    element: new Set(),

    weapons: new Set(),

    from: new Set()

};


// ==============================
// HTML要素
// ==============================

const characterList =
    document.querySelector("#characterList");

const resultCount =
    document.querySelector("#resultCount");

const nameSearch =
    document.querySelector("#nameSearch");

const filterModeButtons =
    document.querySelectorAll("#filterMode button");


// ==============================
// フィルターボタン作成
// ==============================

function createFilterButtons() {

    filterModeButtons.forEach(button => {

        button.addEventListener(
            "click",
            () => setFilterMode(button.dataset.mode)
        );

    });

    // 元素
    createButtons(
        "#elementFilter",
        ELEMENTS,
        "element",
        true
    );


    // 武器
    createButtons(
        "#weaponFilter",
        WEAPONS,
        "weapons"
    );


    // 地域
    createButtons(
        "#regionFilter",
        REGIONS,
        "from"
    );


    // Rank
    document
        .querySelectorAll("#rankFilter button")
        .forEach(button => {

            button.addEventListener(
                "click",
                () => toggleFilter(button, "rank")
            );

        });


    // 性別
    document
        .querySelectorAll("#genderFilter button")
        .forEach(button => {

            button.addEventListener(
                "click",
                () => toggleFilter(button, "gender")
            );

        });

}


// ==============================
// 絞り込み方式
// ==============================

function setFilterMode(mode) {

    filterMode = mode;

    filterModeButtons.forEach(button => {

        button.classList.toggle(
            "active",
            button.dataset.mode === filterMode
        );

    });

    if (filterMode === "radio") {

        Object.entries(filters).forEach(([filterKey, selected]) => {

            if (selected.size <= 1) {
                return;
            }

            const firstValue = selected.values().next().value;

            selected.clear();
            selected.add(firstValue);

            document
                .querySelectorAll(`[data-filter-key="${filterKey}"]`)
                .forEach(button => {

                    button.classList.toggle(
                        "active",
                        button.dataset.value === firstValue
                    );

                });

        });

    }

    renderCharacters();

}


// ==============================
// ボタンを生成
// ==============================

function createButtons(
    selector,
    values,
    filterKey,
    useIcon = false
) {

    const parent =
        document.querySelector(selector);


    values.forEach(value => {

        const button =
            document.createElement("button");

        button.type = "button";

        button.dataset.value = value;
        button.dataset.filterKey = filterKey;


        // 元素アイコン
        if (useIcon) {

            button.className = "icon-button";


            const image =
                document.createElement("img");

            image.src =
                `${ELEMENT_IMAGE_DIR}${value}.png`;

            image.alt = value;


            // 画像が存在しなくても
            // ボタン自体は使用可能
            image.onerror = () => {

                image.style.display = "none";

            };


            const label =
                document.createElement("span");

            label.textContent = value;


            button.append(
                image,
                label
            );

        }

        // 通常のボタン
        else {

            button.textContent = value;

        }


        // クリック時
        button.addEventListener(
            "click",
            () => toggleFilter(
                button,
                filterKey
            )
        );


        parent.appendChild(button);

    });

}


// ==============================
// フィルター切り替え
// ==============================

function toggleFilter(
    button,
    filterKey
) {

    const value =
        button.dataset.value;

    const isSelected =
        filters[filterKey].has(value);

    if (filterMode === "radio" && isSelected) {

        filters[filterKey].clear();
        button.classList.remove("active");
        renderCharacters();
        return;

    }

    if (filterMode === "radio") {

        filters[filterKey].clear();

        document
            .querySelectorAll(`[data-filter-key="${filterKey}"]`)
            .forEach(filterButton => {

                filterButton.classList.remove("active");

            });

    }


    // すでに選択されている
    if (
        filters[filterKey].has(value)
    ) {

        filters[filterKey].delete(value);

        button.classList.remove("active");

    }

    // 選択されていない
    else {

        filters[filterKey].add(value);

        button.classList.add("active");

    }


    // 条件変更後に再表示
    renderCharacters();

}


// ==============================
// 条件判定
// ==============================

function matchesFilter(
    character,
    key
) {

    const selected =
        filters[key];


    // 選択なし
    //
    // ↓
    // 条件を指定していないので
    // 全員を通す
    if (
        selected.size === 0
    ) {

        return true;

    }


    // 選択された条件の
    // どれかに一致
    return selected.has(
        String(character[key])
    );

}


// ==============================
// キャラクター表示
// ==============================

function renderCharacters() {

    const keyword =
        normalizeSearchText(nameSearch.value);
    const fullNameSearchMatches = new Set();


    const filteredCharacters =
        characters.filter(character => {

            const searchTerms =
                characterSearchIndex.get(character.name) || {
                    partial: [],
                    exact: []
                };

            const nameMatch = searchTerms.partial.some(value =>
                value.startsWith(keyword)
            );
            const fullNameMatch = keyword !== "" &&
                searchTerms.exact.some(value => value === keyword);

            if (fullNameMatch) {
                fullNameSearchMatches.add(character.name);
            }


            // すべての条件をチェック
            return (

                (nameMatch || fullNameMatch) &&

                matchesFilter(
                    character,
                    "rank"
                ) &&

                matchesFilter(
                    character,
                    "gender"
                ) &&

                matchesFilter(
                    character,
                    "element"
                ) &&

                matchesFilter(
                    character,
                    "weapons"
                ) &&

                matchesFilter(
                    character,
                    "from"
                )

            );

        });


    // 件数
    resultCount.textContent =
        `${filteredCharacters.length} / ${characters.length} 件`;


    // 一度クリア
    characterList.innerHTML = "";


    // 該当なし
    if (
        filteredCharacters.length === 0
    ) {

        characterList.innerHTML = `
            <div class="no-result">
                条件に一致するキャラクターがいません。
            </div>
        `;

        return;

    }


    const fragment =
        document.createDocumentFragment();


    // キャラクターを生成
    filteredCharacters.forEach(
        character => {


            const card =
                document.createElement("article");

            card.className =
                "character-card";
            card.tabIndex = 0;
            card.setAttribute("role", "button");
            card.setAttribute(
                "aria-label",
                `${character.name}の詳細を表示`
            );
            card.addEventListener(
                "click",
                () => showCharacterDetails(
                    character,
                    fullNameSearchMatches.has(character.name)
                )
            );
            card.addEventListener("keydown", event => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    showCharacterDetails(
                        character,
                        fullNameSearchMatches.has(character.name)
                    );
                }
            });


            // ======================
            // キャラクター画像
            // ======================

            const image =
                document.createElement("img");

            image.className =
                "character-image";

            image.src =
                `${CHARACTER_IMAGE_DIR}${character.name}.png`;

            image.alt =
                character.name;

            image.loading =
                "lazy";


            // ======================
            // 名前
            // ======================

            const name =
                document.createElement("div");

            name.className =
                "character-name";

            name.textContent =
                character.name;

            if (fullNameSearchMatches.has(character.name)) {
                const tag =
                    document.createElement("span");
                tag.className =
                    "character-name-tag";
                tag.textContent =
                    "本名";
                name.appendChild(tag);
            }


            // ======================
            // Rank
            // ======================

            const rank =
                document.createElement("div");

            rank.className =
                "character-rank";


            if (character.rank === 5) {

                rank.textContent =
                    "☆☆☆☆☆";

            }
            else {

                rank.textContent =
                    "☆☆☆☆";

            }


            // ======================
            // 性別・武器種
            // ======================

            const meta =
                document.createElement("div");

            meta.className =
                "character-meta";

            meta.textContent =
                `${character.gender} / ${character.weapons}`;


            // ======================
            // カードに追加
            // ======================

            card.append(
                image,
                name,
                rank,
                meta
            );


            fragment.appendChild(card);

        }
    );


    characterList.appendChild(
        fragment
    );

}


function showCharacterDetails(character, isSecretNameMatch = false) {
    const alias =
        characterAliases.get(character.name);

    const dialog =
        document.createElement("dialog");
    dialog.className =
        "character-detail-dialog";

    const panel =
        document.createElement("div");
    panel.className =
        "character-detail-panel";
    if (isSecretNameMatch && alias?.fullname) {
        panel.classList.add("secret-name-unlocked");
    }

    const closeButton =
        document.createElement("button");
    closeButton.type =
        "button";
    closeButton.className =
        "character-detail-close";
    closeButton.setAttribute(
        "aria-label",
        "詳細を閉じる"
    );
    closeButton.textContent =
        "×";

    const image =
        document.createElement("img");
    image.className =
        "character-detail-image";
    image.src =
        `${CHARACTER_IMAGE_DIR}${character.name}.png`;
    image.alt =
        character.name;

    const heading =
        document.createElement("div");
    heading.className =
        "character-detail-heading";

    const title =
        document.createElement("h2");
    title.textContent =
        character.name;
    heading.appendChild(title);

    if (isSecretNameMatch && alias?.fullname) {
        const unlocked =
            document.createElement("div");
        unlocked.className =
            "secret-name-label";
        unlocked.textContent =
            "本名";
        heading.appendChild(unlocked);

        const fullName =
            document.createElement("p");
        fullName.className =
            "character-detail-fullname";
        fullName.textContent =
            alias.fullname;
        heading.appendChild(fullName);
    }

    const details =
        document.createElement("dl");
    details.className =
        "character-detail-list";

    const fields = [
        ["レアリティ", `${character.rank}★`],
        ["性別", character.gender],
        ["元素", character.element],
        ["武器", character.weapons],
        ["所属地域", character.from],
        ["実装バージョン", character.version]
    ];

    if (character.hiragana) {
        fields.push(["ひらがな", character.hiragana]);
    }
    if (isSecretNameMatch && alias?.reading) {
        fields.push(["本名の読み", alias.reading]);
    }

    fields.forEach(([label, value]) => {
        const term =
            document.createElement("dt");
        term.textContent =
            label;

        const description =
            document.createElement("dd");
        description.textContent =
            value;

        details.append(
            term,
            description
        );
    });

    const gameWithLink =
        document.createElement("a");
    gameWithLink.className =
        "character-detail-link";
    gameWithLink.href =
        character.gamewithUrl ||
        `https://gamewith.jp/genshin/search/results?query=${encodeURIComponent(character.name)}`;
    gameWithLink.target =
        "_blank";
    gameWithLink.rel =
        "noopener noreferrer";
    gameWithLink.textContent =
        "詳しく調べる ↗";

    panel.append(
        closeButton,
        image,
        heading,
        details,
        gameWithLink
    );
    dialog.appendChild(panel);
    document.body.appendChild(dialog);

    const close = () => {
        dialog.close();
        dialog.remove();
    };

    closeButton.addEventListener(
        "click",
        close
    );
    dialog.addEventListener("click", event => {
        if (event.target === dialog) {
            close();
        }
    });
    dialog.addEventListener("cancel", event => {
        event.preventDefault();
        close();
    });
    dialog.showModal();
}


function normalizeSearchText(value) {
    return String(value)
        .toLocaleLowerCase("ja-JP")
        .normalize("NFKC")
        .replace(/[\s・]/g, "")
        .replace(/[ァ-ブ]/g, char =>
            String.fromCharCode(char.charCodeAt(0) - 0x60)
        );
}


function parseNameCsv(text) {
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
        throw new Error("name.csvの引用符が閉じられていません。");
    }

    if (field !== "" || row.length > 0) {
        row.push(field);
        rows.push(row);
    }

    return rows;
}


function loadCharacterAliases(csvText) {
    const [headers, ...rows] = parseNameCsv(csvText.replace(/^\uFEFF/, ""));
    const nameIndex = headers.indexOf("name");
    const fullNameIndex = headers.indexOf("fullname");
    const readingIndex = headers.indexOf("reading");

    if (nameIndex < 0 || fullNameIndex < 0 || readingIndex < 0) {
        throw new Error("name.csvに必要な列がありません。");
    }

    characterAliases.clear();
    rows.forEach(row => {
        const name = row[nameIndex]?.trim();
        if (!name) return;

        characterAliases.set(name, {
            fullname: row[fullNameIndex] || "",
            reading: row[readingIndex] || ""
        });
    });
}


function buildCharacterSearchIndex() {
    characterSearchIndex.clear();

    characters.forEach(character => {
        const aliases =
            characterAliases.get(character.name) || {};

        const partialTerms = [
            character.name,
            character.hiragana
        ]
            .filter(Boolean)
            .map(normalizeSearchText);

        const exactTerms = [
            aliases.fullname,
            aliases.reading
        ]
            .filter(Boolean)
            .map(normalizeSearchText);

        characterSearchIndex.set(
            character.name,
            {
                partial: partialTerms,
                exact: exactTerms
            }
        );
    });
}


// ==============================
// 名前検索
// ==============================

nameSearch.addEventListener(
    "input",
    renderCharacters
);


// ==============================
// リセット
// ==============================

document
    .querySelector("#clearButton")
    .addEventListener(
        "click",
        () => {


            // すべてのSetを空にする
            Object.values(filters)
                .forEach(set => set.clear());


            // 選択状態を解除
            document
                .querySelectorAll(".active")
                .forEach(button => {

                    button.classList.remove(
                        "active"
                    );

                });


            // 名前検索も空にする
            nameSearch.value = "";


            // 全キャラクター表示
            renderCharacters();

        }
    );


// ==============================
// JSON読み込み
// ==============================

async function init() {

    try {

        const [response, nameResponse] =
            await Promise.all([
                fetch(JSON_PATH),
                fetch(NAME_CSV_PATH)
            ]);


        if (!response.ok) {

            throw new Error(
                `JSON読み込み失敗: ${response.status}`
            );

        }

        if (!nameResponse.ok) {
            throw new Error(
                `名前データ読み込み失敗: ${nameResponse.status}`
            );
        }

        characters =
            await response.json();
        loadCharacterAliases(await nameResponse.text());
        buildCharacterSearchIndex();


        // フィルターボタン作成
        createFilterButtons();


        // ==========================
        // 初期表示
        //
        // filtersのSetはすべて空
        // nameSearchも空
        //
        // ↓
        // 全キャラクターを表示
        // ==========================

        renderCharacters();

    }

    catch (error) {

        console.error(error);

        resultCount.textContent =
            "キャラクターデータを読み込めませんでした。";


        characterList.innerHTML = `
            <div class="no-result">
                キャラクターデータを読み込めませんでした。<br>
                VS CodeのLive Serverなどで
                起動してください。
            </div>
        `;

    }

}


// ==============================
// 実行
// ==============================

init();
