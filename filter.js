
// ==============================
// 設定
// ==============================

const JSON_PATH = "./genshin_characters_sorted_by_version.json";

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
        nameSearch.value
            .trim()
            .toLowerCase();


    const filteredCharacters =
        characters.filter(character => {

            // 名前
            const nameMatch =
                character.name
                    .toLowerCase()
                    .includes(keyword);


            // すべての条件をチェック
            return (

                nameMatch &&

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

        const response =
            await fetch(JSON_PATH);


        if (!response.ok) {

            throw new Error(
                `JSON読み込み失敗: ${response.status}`
            );

        }


        characters =
            await response.json();


        // フィルターボタン作成
        createFilterButtons();


        // ==========================
        // 初期表示
        //
        // filtersのSetはすべて空
        // nameSearchも空
        //
        // ↓
        // 117人全員表示
        // ==========================

        renderCharacters();

    }

    catch (error) {

        console.error(error);

        resultCount.textContent =
            "JSONを読み込めませんでした。";


        characterList.innerHTML = `
            <div class="no-result">
                JSONを読み込めませんでした。<br>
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
