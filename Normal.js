var SUPABASE_URL = window.SUPABASE_URL || "https://wryuxykapnglfuzumuzi.supabase.co";
var SUPABASE_ANON_KEY = window.SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndyeXV4eWthcG5nbGZ1enVtdXppIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQyMTAyMTgsImV4cCI6MjA5OTc4NjIxOH0.U9hyv48uuMKUtCCSYeH4P2cxyAKcgw0aivTML-4Hg4w";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let dbCache = {
    chain: 0,
    curQPlayer: 0,
    currentPlayer: 0,
    currentQ: 0,
    currentRound: 0,
    leftCorrect: 0,
    leftNums: [],
    questionsData: {},
    roundSD: 0,
    showStatsBoard: false,
    rightCorrect: 0,
    rightNums: [],
    timeLeft: 0,
    weakestlink_config: {}
};
function updateDB(payload) {
    console.log("Đang đẩy dữ liệu lên Supabase:", payload); // XEM TRONG F12
    supabaseClient.from('twl_state')
        .update(payload)
        .eq('id', 1)
        .then(({ error }) => {
            if (error) console.error("LỖI KHI LƯU VÀO DB:", error);
            else console.log("Lưu Supabase thành công!");
        });
}

function updateDbCache(data) {
    dbCache.chain = data.current_chain;
    dbCache.curQPlayer = data.final_current_turn;
    dbCache.currentPlayer = data.final_current_player; 
    dbCache.currentQ = data.current_q;
    dbCache.currentRound = data.current_round;
    dbCache.leftCorrect = data.final_score_p1;
    dbCache.leftNums = data.final_q_states_p1 || [];
    dbCache.questionsData = data.questions || {};
    dbCache.roundSD = data.round_sd || 0;
    dbCache.showStatsBoard = data.show_stats_board || false;
    dbCache.rightCorrect = data.final_score_p2;
    dbCache.rightNums = data.final_q_states_p2 || [];
    dbCache.timeLeft = data.time_left;

    let config = dbCache.weakestlink_config || {};
    config.numOfPlayers = data.num_players;
    config.autoBank = data.auto_bank;
    config.bank = data.round_bank;
    config.currentPlayer = data.active_player_index;
    config.currentRound = data.current_round;
    config.firstPlayerIndex = data.first_player;
    config.finalMaxTurn = data.final_max_turn;
    config.finalPlayer1 = data.final_players ? data.final_players["1"] : "";
    config.finalPlayer2 = data.final_players ? data.final_players["2"] : "";
    config.limitCash = data.limit_cash;
    config.nextPlayer = data.next_player_index;

    let now = Date.now();
    if (now - (dbCache.lockStats || 0) > 1500) {
        let playerNames = [];
        let playerStatus = [];
        let playerStats = [];
        let totalCorrect = 0;
        let totalQuestions = 0;
        
        if (data.players && Array.isArray(data.players)) {
            for (let i = 0; i < 9; i++) {
                let p = data.players[i];
                playerNames.push(p.name || "Player " + (i + 1));
                playerStatus.push(p.status || "alive");
                playerStats.push({
                    correct: p.correct || 0,
                    total: p.answered || 0,
                    money: p.banked || 0,
                    time: p.total_time || 0,
                    vote: p.vote || 0
                });
                totalCorrect += (p.correct || 0);
                totalQuestions += (p.answered || 0);
            }
        }
        config.playerNames = playerNames;
        config.playerStatus = playerStatus;
        config.playerStats = playerStats;
        config.totalCorrect = totalCorrect;
        config.totalQuestions = totalQuestions;
    } else {
        // Đang trong thời gian khóa, giữ nguyên dữ liệu nội bộ
        config.playerNames = dbCache.weakestlink_config.playerNames;
        config.playerStatus = dbCache.weakestlink_config.playerStatus;
        config.playerStats = dbCache.weakestlink_config.playerStats;
        config.totalCorrect = dbCache.weakestlink_config.totalCorrect;
        config.totalQuestions = dbCache.weakestlink_config.totalQuestions;
    }
    config.prefix = data.currency_prefix;
    config.rounds = data.rounds_config;
    config.screen = data.game_phase;
    config.suffix = data.currency_suffix;
    config.totalBank = data.total_bank;
    
    dbCache.weakestlink_config = config;
}

async function fetchSupabaseState() {
    const { data, error } = await supabaseClient.from('twl_state').select('*').eq('id', 1).single();
    if (data && !error) {
        updateDbCache(data);
    }
}

// Theo dõi realtime
supabaseClient.channel('custom-all-channel')
.on('postgres_changes', { event: '*', schema: 'public', table: 'twl_state' }, (payload) => {
    updateDbCache(payload.new);
    // if (typeof updateChainUI === 'function') {
    //     updateChainUI(); 
    // }
    // if (typeof renderLocalConfig === 'function') {
    //     renderLocalConfig();
    // }
})
.subscribe();

// Lấy dữ liệu ngay khi vừa tải
fetchSupabaseState();

const blueSpriteFrames = [];
const BLUE_TOTAL = 35;
const yellowSpriteFrames = [];
const YELLOW_TOTAL = 30;
const blackSpriteFrames = [];
const BLACK_TOTAL = 30;

for (let i = 0; i < BLUE_TOTAL; i++) {
    const num = String(i).padStart(5, "0");
    const img = new Image();
    img.src = `Graphics/SpriteBlue/Blue_${num}.png`;
    blueSpriteFrames.push(img);
}
for (let i = 0; i < YELLOW_TOTAL; i++) {
    const num = String(i).padStart(5, "0");
    const img = new Image();
    img.src = `Graphics/SpriteYellow/Yellow_${num}.png`;
    yellowSpriteFrames.push(img);
}
for (let i = 0; i < BLACK_TOTAL; i++) {
    const num = String(i).padStart(5, "0");
    const img = new Image();
    img.src = `Graphics/SpriteBlack/Black_${num}.png`;
    blackSpriteFrames.push(img);
}

// Khởi tạo Audio
const quesAudio = new Audio("Sounds/180s.mp3"); quesAudio.volume = 0.7;
const winAudio = new Audio("Sounds/Win.mp3");
const stingAudio = new Audio("Sounds/MainSting.mp3");
const correctAudio = new Audio("Sounds/Right.mp3"); correctAudio.volume = 0.2;
const wrongAudio = new Audio("Sounds/Wrong.mp3"); wrongAudio.volume = 0.7;
const bankAudio = new Audio("Sounds/Bank.mp3"); bankAudio.volume = 0.5;
const pauseAudio = new Audio("Sounds/Pause.mp3"); pauseAudio.volume = 0.7;
const pause2Audio = new Audio("Sounds/Pause2.mp3"); pause2Audio.volume = 0.6;
const start = new Audio("Sounds/StartTheClock.mp3");

const STORAGE_KEY = "weakestlink_config";

// Tải cấu hình ban đầu
let conf = dbCache.weakestlink_config || {};
let numOfPlayers = conf.numOfPlayers;
let playerNames = conf.playerNames;
let playerStatus = conf.playerStatus ?? Array(9).fill("alive");
let currentPlayer = conf.currentPlayer ?? 0;
let values = [0, 1000, 2000, 3000, 4000, 5000, 7500, 10000, 25000, 50000];
let chain = parseInt(conf.chain) || 0;
let bank = conf.bank ?? 0;
let totalBank = conf.totalBank ?? 0;
let currencyPrefix = conf.prefix;
let currencySuffix = conf.suffix;
let autoBank = conf.autoBank ?? false;
let limitCash = conf.limitCash ?? false;

let started = false;
let questions = [];
let currentQ = 0;
let historySnapshot = null;
let timeLimit = 180; 
let timeLeft = 0;
let timerInterval = null;
let playerTurnStart = 0;
let rounds = conf.rounds;
let currentRound = 0;
let isPaused = false;
let isGlobalHidden = false;

let bars = [];
let moveTimers = [];

// DOM Elements & Camera (Đợi khi trang load xong)
let barsDiv, quesBarImg;
window.addEventListener("DOMContentLoaded", () => {
    barsDiv = document.getElementById("bars");
    quesBarImg = document.querySelector("#quesBar img");
});

// ==========================================
// 2. CÁC HÀM TIỆN ÍCH & LOGIC HỆ THỐNG
// ==========================================
function applySprite(barObj, color) {
    let frame = 0;
    let lastTime = Date.now();
    
    barObj.isPlayingSprite = true;
    barObj.targetColor = color; // Gắn nhãn màu hiện tại cho bar để theo dõi

    function loop() {
        // KHÓA BÓNG MA: Nếu lệnh cũ bị tắt ngang hoặc bị đổi màu, dừng ngay lập tức
        if (!barObj.isPlayingSprite || barObj.targetColor !== color) return;

        const currentTime = Date.now();
        // Chạy với tốc độ 25fps (mỗi 40ms)
        if (currentTime - lastTime >= 30) {
            if (color === "blue") barObj.img.src = blueSpriteFrames[frame].src;
            else if (color === "yellow") barObj.img.src = yellowSpriteFrames[frame].src;
            else if (color === "black") barObj.img.src = blackSpriteFrames[frame].src;
            
            frame++;
            lastTime = currentTime; 
        }

        // Kiểm tra xem đã chạy hết tổng số frame chưa
        if (color === "blue") {
            if (frame < BLUE_TOTAL) barObj.spriteTimer = requestAnimationFrame(loop);
            else stopSprite(barObj, color);
        } else if (color === "yellow") {
            if (frame < YELLOW_TOTAL) barObj.spriteTimer = requestAnimationFrame(loop);
            else stopSprite(barObj, color);
        } else if (color === "black") {
            if (frame < BLACK_TOTAL) barObj.spriteTimer = requestAnimationFrame(loop);
            else stopSprite(barObj, color);
        }
    }
    loop();
}

function stopSprite(barObj, color) {
    barObj.isPlayingSprite = false;
    // Gắn cứng frame cuối cùng khi hoạt ảnh kết thúc
    if (color === "blue") barObj.img.src = blueSpriteFrames[BLUE_TOTAL - 1].src;
    if (color === "yellow") barObj.img.src = yellowSpriteFrames[YELLOW_TOTAL - 1].src;
    if (color === "black") barObj.img.src = blackSpriteFrames[BLACK_TOTAL - 1].src;
}

function changeColorBar(i, color) {
    // 🛡️ LỚP KHIÊN CHỐNG SPAM (QUAN TRỌNG NHẤT):
    // Nếu bar này ĐÃ ĐƯỢC GẮN đúng cái màu này rồi -> BỎ QUA LUÔN!
    // Tuyệt đối không hủy vòng lặp, không reset frame về 0.
    if (bars[i].targetColor === color && color !== "black") {
        return;
    }

    // Nếu là lệnh chuyển sang màu mới, thì xóa sạch vết tích cũ đi rồi chạy màu mới
    bars[i].isPlayingSprite = false;
    if (bars[i].spriteTimer) {
        cancelAnimationFrame(bars[i].spriteTimer);
    }
    
    applySprite(bars[i], color);
}
function getDefaultRounds() {
    let rounds = {};
    // Tạo 9 vòng với key là chuỗi "1" đến "9"
    for (let i = 1; i <= 9; i++) {
        rounds[String(i)] = {
            time: 150,
            values: {
                "1": 1000,
                "2": 2000,
                "3": 3000,
                "4": 4000,
                "5": 5000,
                "6": 7500,
                "7": 10000,
                "8": 25000,
                "9": 50000
            }
        };
    }
    return rounds;
}
function saveRounds() {
    let conf = dbCache.weakestlink_config || {};
    conf.screen = conf.screen || "game";
    let status = playerStatus || Array(numOfPlayers).fill("alive");
    let nextPlayer = currentPlayer;
    do {
        nextPlayer++;
        if (nextPlayer >= numOfPlayers) nextPlayer = 0;
    } while (status[nextPlayer] === "out");

    let playersArray = [];
    for (let i = 0; i < 9; i++) {
        playersArray.push({
            name: playerNames ? playerNames[i] : "Player " + (i + 1),
            status: status ? status[i] : "alive",
            correct: conf.playerStats && conf.playerStats[i] ? conf.playerStats[i].correct : 0,
            answered: conf.playerStats && conf.playerStats[i] ? conf.playerStats[i].total : 0,
            banked: conf.playerStats && conf.playerStats[i] ? conf.playerStats[i].money : 0,
            total_time: conf.playerStats && conf.playerStats[i] ? conf.playerStats[i].time : 0,
            vote: conf.playerStats && conf.playerStats[i] ? conf.playerStats[i].vote : 0
        });
    }
    conf.numOfPlayers = numOfPlayers;
    conf.prefix = currencyPrefix;
    conf.suffix = currencySuffix;
    conf.autoBank = autoBank;
    conf.limitCash = limitCash;
    conf.currentRound = currentRound;
    conf.rounds = rounds;
    conf.bank = bank;
    conf.totalBank = totalBank;
    conf.playerNames = playerNames;
    conf.playerStatus = status;
    conf.currentPlayer = currentPlayer;
    conf.nextPlayer = nextPlayer;

    dbCache.weakestlink_config = conf;

    updateDB({
        num_players: numOfPlayers,
        auto_bank: autoBank,
        round_bank: bank,
        active_player_index: currentPlayer,
        current_round: currentRound,
        final_max_turn: conf.finalMaxTurn || 5,
        final_players: { "1": conf.finalPlayer1 || "", "2": conf.finalPlayer2 || "" },
        limit_cash: limitCash,
        next_player_index: nextPlayer,
        players: playersArray,
        currency_prefix: currencyPrefix,
        rounds_config: rounds,
        game_phase: conf.screen,
        currency_suffix: currencySuffix,
        total_bank: totalBank,
        first_player: conf.firstPlayerIndex,

        current_chain: chain,
        final_current_turn: dbCache.curQPlayer || 0,
        final_current_player: dbCache.currentPlayer || 0, 
        current_q: currentQ,
        final_score_p1: dbCache.leftCorrect || 0,
        final_q_states_p1: dbCache.leftNums || [],
        questions: dbCache.questionsData || {},
        final_score_p2: dbCache.rightCorrect || 0,
        final_q_states_p2: dbCache.rightNums || [],
        time_left: timeLeft,
        round_sd: dbCache.roundSD || 0,
        show_stats_board: dbCache.showStatsBoard || false
    });
}
function allowOnlyNumbers(input) {
    input.addEventListener("input", () => {
        input.value = input.value.replace(/\D/g, ""); // xoá mọi ký tự không phải số
    });
}
function renderConfig() {
    const roundKey = String(currentRound + 1);
    if (!rounds) rounds = {};
    if (!rounds[roundKey]) rounds[roundKey] = { time: 180, values: {} };
    const r = rounds[roundKey];

    document.getElementById("currencyPrefix").value = currencyPrefix;
    document.getElementById("currencyPrefix").onchange = (e) => {
        currencyPrefix = e.target.value;
        saveRounds();
    };

    document.getElementById("currencySuffix").value = currencySuffix;
    document.getElementById("currencySuffix").onchange = (e) => {
        currencySuffix = e.target.value;
        saveRounds();
    };

    const timeInput = document.getElementById("roundTime");
    timeInput.value = r.time || 0;
    timeInput.onchange = (e) => {
        rounds[roundKey].time = Number(e.target.value) || 0;
        saveRounds(); 
    };

    const box = document.getElementById("valuesBox");
    box.innerHTML = "";

    for (let i = 1; i <= 9; i++) {
        let input = document.createElement("input");
        input.type = "text";
        const valKey = String(i);
        input.value = (r.values && r.values[valKey]) ? r.values[valKey] : 0;
        if(i > numOfPlayers) input.style.background = "#363636";
        allowOnlyNumbers(input);

        input.onchange = () => {
            if (!rounds[roundKey].values) rounds[roundKey].values = {};
            rounds[roundKey].values[valKey] = Number(input.value.replace(/\D/g, "")) || 0;
            saveRounds(); 
        };

        box.appendChild(input);
    }

    document.getElementById("applyNextRoundsBtn").onclick = () => {
        if (!rounds[roundKey] || !rounds[roundKey].values) return;
        const currentValues = JSON.parse(JSON.stringify(rounds[roundKey].values));

        for (let i = currentRound + 2; i <= 8; i++) {
            const nextKey = String(i);
            if (!rounds[nextKey]) rounds[nextKey] = { time: 180, values: {} };
            rounds[nextKey].values = JSON.parse(JSON.stringify(currentValues));
        }

        saveRounds();
        alert("Đã áp dụng cây tiền cho các vòng sau!");
    };

    const playerInput = document.getElementById("numPlayersInput");
    playerInput.value = numOfPlayers;

    playerInput.onchange = (e) => {
        let val = Number(e.target.value);
        if (val < 2) val = 2;
        if (val > 9) val = 9;
        numOfPlayers = val;
        playerInput.value = val;
        saveRounds();
        renderConfig();
    };

    const autoBankInput = document.getElementById("autoBankInput");
    const limitCashInput = document.getElementById("limitCashInput");

    autoBankInput.checked = autoBank;
    limitCashInput.checked = limitCash;

    autoBankInput.onchange = () => {
        autoBank = autoBankInput.checked;
        saveRounds();
    };

    limitCashInput.onchange = () => {
        limitCash = limitCashInput.checked;
        saveRounds();
    };

    const totalBankInput = document.getElementById("totalBankInput");
    const bankInput = document.getElementById("bankInput");

    totalBankInput.value = totalBank;
    bankInput.value = bank;
    allowOnlyNumbers(totalBankInput);
    allowOnlyNumbers(bankInput);

    const namesBox = document.getElementById("namesBox");
    namesBox.innerHTML = "";
    
    let conf = dbCache.weakestlink_config || {};

    for (let i = 0; i < 9; i++) {
        const row = document.createElement("div");
        row.style.display = "grid";
        row.style.gridTemplateColumns = "1fr 40px 40px"; 
        row.style.justifyItems = "center";
        row.style.alignItems = "center";
        row.style.gap = "10px";

        // ===== INPUT NAME =====
        const input = document.createElement("input");
        input.type = "text";
        input.value = playerNames[i] || "";
        input.placeholder = "Player " + (i + 1);

        if (i >= numOfPlayers) {
            input.style.background = "#363636";
        }

        input.onchange = () => {
            playerNames[i] = input.value;
            saveRounds();
        };

        // ===== CHECKBOX 2: OUT =====
        const check = document.createElement("input");
        check.type = "checkbox";
        check.checked = playerStatus[i] === "out";

        check.onchange = () => {
            playerStatus[i] = check.checked ? "out" : "alive";
            saveRounds();
            renderConfig();
        };

        // ===== CHECKBOX 1: FIRST PLAYER =====
        const firstCheck = document.createElement("input");
        firstCheck.type = "radio"; // Đổi thành radio
        firstCheck.name = "firstPlayerGroup_Normal"; // Đặt tên nhóm
        firstCheck.classList.add("first-player-checkbox");

        const firstIndex = conf.firstPlayerIndex;
        firstCheck.checked = firstIndex === i;

        firstCheck.onchange = () => {
            if (firstCheck.checked) {
                conf.firstPlayerIndex = i;
                dbCache.weakestlink_config = conf;
                saveRounds();
                renderConfig(); 
            } else {
                conf.firstPlayerIndex = null;
                dbCache.weakestlink_config = conf;
                saveRounds();
            }
        };

        if (playerStatus[i] === "out" && i < numOfPlayers) {
            input.style.background = "#440000";
            input.style.color = "#000000";
        }

        row.appendChild(input);        
        row.appendChild(firstCheck);   
        row.appendChild(check);        

        namesBox.appendChild(row);
    }
}
document.querySelectorAll(".roundBtn").forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll(".roundBtn")
            .forEach(b => b.classList.remove("active"));

        btn.classList.add("active");
        currentRound = Number(btn.dataset.round);

        renderConfig();
    };
});
function getQuestionByIndex(index) {
    const data = dbCache.questionsData || {};
    return data[index]?.q || "Chưa có câu hỏi thứ " + index;
}
function formatTime(sec) {
    const m = Math.floor(sec / 60); const s = sec % 60;
    return m === 0 ? `:${s.toString().padStart(2, "0")}` : `${m}:${s.toString().padStart(2, "0")}`;
}
function formatMoney(value) { return currencyPrefix + value + currencySuffix; }

function fitExactly2Lines(text) {
    const el = document.getElementById("quesText");
    const width = el.clientWidth;
    const words = text.trim().split(" ");
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    ctx.font = `${getComputedStyle(el).fontSize} ${getComputedStyle(el).fontFamily}`;
    let bestLine1 = "", bestWidth = 0, bestIndex = 0;
    for (let i = 1; i <= words.length; i++) {
        const test = words.slice(0, i).join(" ");
        const w = ctx.measureText(test).width;
        if (w <= width && w > bestWidth) {
            bestWidth = w;
            bestLine1 = test;
            bestIndex = i;
        }
    }
    if (!bestLine1) {
        bestLine1 = words[0];
        bestIndex = 1;
    }
    let line2 = words.slice(bestIndex).join(" ");
    if (ctx.measureText(line2).width > width) {
        let best = null;
        for (let i = 1; i < words.length; i++) {
            const l1 = words.slice(0, i).join(" ");
            const l2 = words.slice(i).join(" ");
            const maxW = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width);
            if (!best || maxW < best.maxW) best = { l1, l2, maxW };
        }
        bestLine1 = best.l1;
        line2 = best.l2;
    }
    el.innerHTML = `<div class="inner" id="inner"><div class="line">${bestLine1}</div><div class="line">${line2}</div></div>`;
    const inner = document.getElementById("inner");
    const scaleX = Math.min(1, width / Math.max(ctx.measureText(bestLine1).width, ctx.measureText(line2).width));
    inner.style.transform = `scaleX(${scaleX})`;
    inner.style.gap = `${4 / scaleX}px`;
}

function showQuestion() {
    const el = document.getElementById("quesText");
    const quesBar = document.getElementById("quesBar");
    const qText = getQuestionByIndex(currentQ + 1 + 36 * currentRound);

    quesBar.style.transform = "translateX(-50%) scale(0)";

    // 1. Dọn dẹp Khung chứa Media cũ (nếu có)
    const oldWrapper = document.getElementById("mediaWrapper");
    if (oldWrapper) oldWrapper.remove();

    // 2. Xử lý Media mới
    const imgMatch = qText.match(/\[img:\s*(.*?)\s*\]/i);
    const vidMatch = qText.match(/\[vid:\s*(.*?)\s*\]/i);

    if (imgMatch || vidMatch) {
        let cleanText = qText.replace(/\[img:\s*(.*?)\s*\]/gi, '').replace(/\[vid:\s*(.*?)\s*\]/gi, '').trim();

        // KHUNG TÀNG HÌNH BAO NGOÀI
        let mediaWrapper = document.createElement("div");
        mediaWrapper.id = "mediaWrapper";
        mediaWrapper.style.cssText = "position: absolute; left: 50%; top: 75%; width: clamp(500px, 50vw, 900px); transform: translateX(-50%); z-index: 10; pointer-events: none; transition: opacity 0.2s ease;";

        // CỤM CHỨA KHUNG ĐỒ HỌA + ẢNH CÂU HỎI
        let mediaBox = document.createElement("div");
        mediaBox.style.cssText = "position: absolute; left: -315px; top: -240px; width: 320px; height: 240px; display: flex; align-items: center; justify-content: center; clip-path: inset(0 50% 0 50%); transition: clip-path 0.7s cubic-bezier(0.25, 1, 0.5, 1);";

        // 1. Ảnh Đồ họa nền
        let frameBg = document.createElement("img");
        frameBg.src = "Graphics/Image.png";
        frameBg.style.cssText = "position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: contain; z-index: 1;";

        // 2. Ảnh/Video của câu hỏi
        let mediaElement = document.createElement(imgMatch ? "img" : "video");
        mediaElement.src = imgMatch ? `ImageQues/${imgMatch[1]}` : `VideoQues/${vidMatch[1]}`;
        mediaElement.id = "quesMedia";

        if (vidMatch) {
            mediaElement.autoplay = true;
            mediaElement.loop = true;
        }

        // Ép cố định kích thước Width và Height
        mediaElement.style.cssText = "position: relative; z-index: 2; width: 310px; height: 182px; border-radius: 10px; object-fit: fill; pointer-events: auto;";

        // Lồng vào nhau
        mediaBox.appendChild(frameBg);
        mediaBox.appendChild(mediaElement);
        mediaWrapper.appendChild(mediaBox);
        document.body.appendChild(mediaWrapper); // Gắn thẳng vào body

        // Đợi 50 mili-giây để trình duyệt nhận diện trạng thái bị bóp, sau đó mở bung ra
        setTimeout(() => {
            if(mediaBox) mediaBox.style.clipPath = "inset(0 0 0 0)";
        }, 50);

        el.innerText = cleanText;
        fitExactly2Lines(cleanText);
    } else {
        el.innerText = qText;
        fitExactly2Lines(qText);
    }

    quesBar.classList.remove("show", "hidden-opacity");
    void quesBar.offsetWidth; // Ép trình duyệt load lại layout
    quesBar.classList.add("show");
    quesBar.style.transform = "translateX(-50%) scale(1)";
    saveRounds();
}
function hideQuestion() {
    document.getElementById("quesBar").classList.remove("show");
    document.getElementById("quesBar").classList.add("hidden-opacity");
    
    // Xóa luôn hình ảnh nếu có
    const mediaWrapper = document.getElementById("mediaWrapper");
    if (mediaWrapper) mediaWrapper.remove();
    closeMediaWipe();
}
function closeMediaWipe() {
    const mediaWrapper = document.getElementById("mediaWrapper");
    if (mediaWrapper) {
        // Tìm cụm chứa bên trong (mediaBox)
        const mediaBox = mediaWrapper.querySelector("div");
        if (mediaBox) {
            // Ra lệnh bóp mặt nạ lại vào chính giữa
            mediaBox.style.clipPath = "inset(0 50% 0 50%)";
            
            // Chờ 0.7s (khớp với thời gian transition) rồi mới xóa bỏ HTML
            setTimeout(() => {
                if (mediaWrapper.parentNode) mediaWrapper.remove();
            }, 700);
        } else {
            // Nếu không có hộp bên trong, xóa ngay lập tức
            mediaWrapper.remove();
        }
    }
}
function nextQuestion() {
    currentQ = Math.min(35, currentQ + 1);
    showQuestion();
    twlChannel.send({
        type: 'broadcast',
        event: 'control_event',
        payload: { action: 'SYNC_Q', payload: currentQ }
    });
}
function previousQuestion() {
    currentQ = Math.max(0, currentQ - 1);
    twlChannel.send({
        type: 'broadcast',
        event: 'control_event',
        payload: { action: 'SYNC_Q', payload: currentQ }
    });
    showQuestion();
}

function showTimeBar() {
    const timeBar = document.getElementById("timeBar");
    const timeText = document.getElementById("timeText");
    timeLeft = timeLimit;
    timeBar.classList.remove("show", "hidden-opacity");
    timeBar.offsetHeight; timeBar.classList.add("show");
    timeText.innerText = formatTime(timeLeft);
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        if (!isPaused) {
            timeLeft--;
            timeText.innerText = formatTime(timeLeft);
            if (timeLeft <= 0) {
                addPlayerTime();
                clearInterval(timerInterval);
            }
            //updateDB({ time_left: timeLeft });
            twlChannel.send({
                type: 'broadcast',
                event: 'control_event',
                payload: { action: 'SYNC_TIME', payload: timeLeft }
            });
        }
    }, 1000);
}

function addPlayerTime() {
    if (!playerTurnStart) return;
    let conf = dbCache.weakestlink_config || {};
    const current = conf.currentPlayer ?? 0;
    if (!conf.playerStats) conf.playerStats = [];
    if (!conf.playerStats[current]) conf.playerStats[current] = {
        correct: 0, total: 0, money: 0, time: 0, vote: 0
    };
    conf.playerStats[current].time += (performance.now() - playerTurnStart) / 1000;
    console.log("Da cong time cho player " + conf.currentPlayer);
    dbCache.weakestlink_config = conf;
    //saveRounds();
    twlChannel.send({
        type: 'broadcast',
        event: 'control_event',
        payload: { action: 'SYNC_STATS', payload: conf.playerStats }
    });
    playerTurnStart = performance.now();
}
function nextPlayer() {
    do {
        currentPlayer++;
        if (currentPlayer >= numOfPlayers) currentPlayer = 0;
        if (currentPlayer < 0) currentPlayer = numOfPlayers - 1;
    } while (playerStatus[currentPlayer] === "out");
    let nextP = currentPlayer;
    do {
        nextP++;
        if (nextP >= numOfPlayers) nextP = 0;
    } while (playerStatus[nextP] === "out");
    let conf = dbCache.weakestlink_config || {};
    conf.currentPlayer = currentPlayer;
    conf.nextPlayer = nextP;
    dbCache.weakestlink_config = conf;
    saveRounds();
    twlChannel.send({
        type: 'broadcast',
        event: 'control_event',
        payload: { action: 'SYNC_P', payload: { current: currentPlayer, next: nextP} }
    });
}
function selectPlayer(player) {
    currentPlayer = player;
    while(playerStatus[currentPlayer] === "out") {
        currentPlayer--;
        if (currentPlayer >= numOfPlayers) currentPlayer = 0;
        if (currentPlayer < 0) currentPlayer = numOfPlayers - 1;
    }
    if (currentPlayer >= numOfPlayers) currentPlayer = numOfPlayers - 1;
    if (currentPlayer < 0) currentPlayer = 0;
    let nextP = currentPlayer;
    do {
        nextP++;
        if (nextP >= numOfPlayers) nextP = 0;
    } while (playerStatus[nextP] === "out");
    let conf = dbCache.weakestlink_config || {};
    conf.currentPlayer = currentPlayer;
    conf.nextPlayer = nextP;
    dbCache.weakestlink_config = conf;
    //saveRounds();
    twlChannel.send({
        type: 'broadcast',
        event: 'control_event',
        payload: { action: 'SYNC_P', payload: { current: currentPlayer, next: nextP} }
    });
}

function createBars() {
    barsDiv.innerHTML = "";
    bars = [];
    for (let i = 0; i <= numOfPlayers; i++) {
        let div = document.createElement("div");
        div.className = "bar";
        let img = document.createElement("img");
        let barObj = { div, img };
        if (i === 0) {
            div.id = "bar0";
            stopSprite(barObj, "black");
            let value = document.createElement("span");
            value.className = "value";
            value.innerText = formatMoney(bank.toLocaleString("en-US"));
            let label = document.createElement("span");
            label.className = "label";
            label.innerText = "QUỸ CHUNG";
            div.appendChild(value);
            div.appendChild(label);
            div.valueText = value;
        }
        else if (i === numOfPlayers) {
            div.id = "barc";
            img.src = blueSpriteFrames[0].src; 
            let value = document.createElement("span");
            value.className = "value";
            value.innerText = formatMoney(values[i].toLocaleString("en-US"));
            div.appendChild(value);
            div.classList.add("bar-c");
            setTimeout(() => {
                applySprite(barObj, "blue");
            }, i * 30);
        } 
        else {
            div.id = `bar${i}`;
            img.src = blueSpriteFrames[0].src; 
            let value = document.createElement("span");
            value.className = "value";
            value.innerText = formatMoney(values[i].toLocaleString("en-US"));
            div.appendChild(value);
            setTimeout(() => {
                applySprite(barObj, "blue");
            }, i * 30);
        }
        div.appendChild(img);
        barsDiv.appendChild(div);
        bars.push(barObj);
    }
}
function resetBars() {
    moveTimers.forEach((timer) => clearTimeout(timer));
    moveTimers = [];
    for (let i = 1; i < numOfPlayers + 1; i++) {
        if (!bars[i]) continue;
        changeColorBar(i, "blue");
        bars[i].div.classList.remove("active");
        bars[i].div.style.removeProperty("--move-y");
        bars[i].div.style.removeProperty("z-index");
    }
    document.querySelectorAll(".bar").forEach(bar => {
        bar.style.transition = "transform 700ms ease-out, width 1500ms ease-out";
    });
}
function clearIntroDelays() {
    bars.forEach((b) => {
        b.div.style.removeProperty("--intro-delay");
    });
}

function animateBankIncrease(amount, duration = 1000) {
    return new Promise(resolve => {
        const startT = performance.now();
        const startVal = bank;
        const endValue = limitCash ? Math.min(startVal + amount, values[numOfPlayers]) : startVal + amount;
        function update(now) {
            const progress = Math.min((now - startT) / duration, 1);
            const current = Math.max(startVal, Math.floor(startVal + (endValue - startVal) * progress));
            bars[0].div.valueText.innerText = formatMoney(current.toLocaleString("en-US"));
            if (progress < 1) requestAnimationFrame(update);
            else {
                bank = endValue;
                saveRounds();
                resolve();
            }
        }
        requestAnimationFrame(update);
    });
}
function moveBarToStack(index) {
    if (!bars[index]) return;
    const bankEl = bars[0].div;
    const bar = bars[index].div;
    const currentCenterY = bar.offsetTop + bar.offsetHeight / 2;
    let targetCenterY = bankEl.offsetTop - 6 - bar.offsetHeight / 2 - ((index - 1) * bar.offsetHeight * (index === numOfPlayers ? 0.48 : 0.6));
    bar.style.setProperty("--move-y", `${targetCenterY - currentCenterY}px`);
    bar.style.zIndex = index + 1;
}
function updatePlayerStats(isCorrect) {
    let conf = dbCache.weakestlink_config || {};
    if (!conf.playerStats) conf.playerStats = Array.from({length: conf.numOfPlayers || 9}, () => ({
        correct: 0, total: 0, money: 0, time: 0, vote: 0
    }));
    conf.totalQuestions = (conf.totalQuestions || 0) + 1;
    if (!conf.playerStats[currentPlayer]){
        conf.playerStats[currentPlayer] = {
            correct: 0, total: 0, money: 0, time: 0, vote: 0
        };
    }
    conf.playerStats[currentPlayer].total++;
    if (isCorrect) {
        conf.playerStats[currentPlayer].correct++;
        conf.totalCorrect = (conf.totalCorrect || 0) + 1;
    }
    dbCache.weakestlink_config = conf;
    dbCache.lockStats = Date.now();
    saveRounds();
    twlChannel.send({
        type: 'broadcast',
        event: 'control_event',
        payload: { action: 'SYNC_STATS', payload: conf.playerStats }
    });
    //saveRounds();
}
function wait(ms) {
    return new Promise(res => setTimeout(res, ms));
}
async function runChain() {
    let oldChain = chain;
    const bankY = bars[0].div.offsetTop;
    const activeIndex = Math.min(oldChain + 1, numOfPlayers);
    const activeBar = bars[activeIndex];
    let img = document.createElement("img");
    resetBars();
    animateBankIncrease(values[oldChain], 1000);
    activeBar.div.classList.remove("active");
    activeBar.div.style.transition = "transform 800ms ease-out";
    activeBar.div.style.transform = "translateY(0px) scale(1)";
    for (let i = 1; i <= oldChain; i++) {
        const bar = bars[i].div;
        const barY = bar.offsetTop;

        bar.style.transition = "transform 800ms ease-out";
        bar.style.transform = `
            translateY(${bankY - barY - 20}px)
            scale(0)
        `;
    }
    await wait(800);
    for (let i = 1; i <= oldChain; i++) {
        const bar = bars[i].div;
        bar.style.transition = "none";
        bar.style.transform = `translateY(0px) scale(0)`;
    }
    document.body.offsetHeight;
    for (let i = 1; i <= oldChain; i++) {
        const bar = bars[i].div;
        bar.style.transition = "transform 800ms ease-out";
        bar.style.transform = `translateY(0px) scale(1)`;
        setTimeout(() => {
            bar.style.removeProperty("transform");
        }, 800);
    }
    chain = 0;
    updateDB({ current_chain: chain });
}
function handleAction(action, payload) {
    const panel = document.getElementById("configPanel");
    const isOpen = panel.style.display === "block";

    if (isOpen) return;
    if (action === 'RELOAD_CONFIG') {
        supabaseClient.from('twl_state').select('*').eq('id', 1).single().then(({ data }) => {
            if (data) {
                updateDbCache(data); // Cập nhật dbCache ngay lập tức bằng dữ liệu mới nhất
            }
            const conf = dbCache.weakestlink_config || {};
            numOfPlayers = conf.numOfPlayers || 9;
            playerNames = conf.playerNames || Array(9).fill("");
            playerStatus = conf.playerStatus || Array(9).fill("alive");
            bank = conf.bank || 0;
            totalBank = conf.totalBank || 0;
            currencyPrefix = conf.prefix || "";
            currencySuffix = conf.suffix || "";
            autoBank = conf.autoBank || false;
            limitCash = conf.limitCash || true;

            currentRound = conf.currentRound || 0;
            const roundKey = String(currentRound + 1);
            let rawValues = conf.rounds?.[roundKey]?.values || {};
            values = [];
            values[0] = 0;
            for(let i=1; i <= 9; i++) {
                values[i] = rawValues[String(i)] || 0;
            }
            
            timeLimit = conf.rounds?.[roundKey]?.time || 180;
            currentQ = dbCache.currentQ || 0;
            chain = dbCache.chain || 0;
            resetBars();
            createBars();
            //saveRounds();
            return;
        });
    }

    if (action === 'START') {
        const elementsToSnap = document.querySelectorAll(".overlay, .container");
        elementsToSnap.forEach(el => el.style.transition = "none");
        
        isGlobalHidden = false;
        document.body.classList.remove("global-hidden");
        
        document.body.offsetHeight; 
        
        elementsToSnap.forEach(el => el.style.transition = "");
        // ----------------------------------------------------
        let currentConf = dbCache.weakestlink_config || {};
        const bankInput = document.getElementById("bankInput");
        const first = currentConf.firstPlayerIndex;
        currentConf.playerStats = Array.from({ length: numOfPlayers }, () => ({
            correct: 0, total: 0, money: 0, time: 0, vote: 0
        }));
        chain = 0;
        currentConf.totalQuestions = 0;
        currentConf.totalCorrect = 0;
        if (!currentConf || !currentConf.rounds) {
            console.warn("config bị thiếu, đang dùng dữ liệu mặc định!");
            currentConf = currentConf || {};
            currentConf.rounds = getDefaultRounds(); 
        }
        let currentRoundIdx = currentConf.currentRound ?? 0;
        let roundKey = String(currentRoundIdx + 1);
        timeLimit = currentConf.rounds[roundKey]?.time || 180;
        timeLeft = timeLimit;
        started = true;
        currentQ = 0;
        isPaused = true;
        currentPlayer = !isNaN(first) ? first : 0;
        currentConf.currentPlayer = currentPlayer;
        quesAudio.currentTime = 0;
        quesAudio.pause();
        stingAudio.currentTime = 0;
        stingAudio.play();
        bank = Number(bankInput.value);
        createBars();
        bars.forEach((b, i) => b.div.style.setProperty("--intro-delay", `${i * 0.03}s`));
        barsDiv.offsetHeight;
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                bars.forEach((b) => b.div.classList.add("show"));
                setTimeout(clearIntroDelays, 1300);
            });
        });
        dbCache.weakestlink_config = currentConf;
        dbCache.currentQ = 0;
        saveRounds();
        return;
    }
    if (!started) return;
    if (action === 'SELECT_PLAYER') {
        let conf = dbCache.weakestlink_config || {};        
        // Nếu đang ở màn hình Voting thì cộng vote
        if (conf.screen === "vote") {
            const pIndex = payload - 1;
            if (pIndex < numOfPlayers) {
                if (!conf.playerStats) {
                    conf.playerStats = Array.from({length: numOfPlayers}, () => ({correct:0, total:0, money:0, time:0, vote:0}));
                }
                if (!conf.playerStats[pIndex]) {
                    conf.playerStats[pIndex] = {correct:0, total:0, money:0, time:0, vote:0};
                }
                // Cộng thêm 1 vote
                conf.playerStats[pIndex].vote = (conf.playerStats[pIndex].vote || 0) + 1;
                dbCache.weakestlink_config = conf;
                saveRounds();
                twlChannel.send({
                    type: 'broadcast',
                    event: 'control_event',
                    payload: { action: 'SYNC_STATS', payload: conf.playerStats }
                });
            }
        } else {
            // Nếu ở màn hình Game bình thường thì chọn người chơi
            selectPlayer(payload - 1);
        }
    }

    // THÊM LỆNH RESET VOTE VÀO ĐÂY
    if (action === 'RESET_VOTES') {
        let conf = dbCache.weakestlink_config || {};
        if (conf.playerStats) {
            conf.playerStats.forEach(stat => {
                if (stat) stat.vote = 0; // Đưa toàn bộ vote về 0
            });
            dbCache.weakestlink_config = conf;
            saveRounds();
        }
    }

    if (action === 'CORRECT') {
        addPlayerTime();
        let conf = dbCache.weakestlink_config || {};
        historySnapshot = {
            chain: chain,
            playerStats: JSON.parse(JSON.stringify(conf.playerStats || [])),
            bank: conf.bank || 0
        };
        if (chain <= numOfPlayers) {
            correctAudio.currentTime = 0;
            correctAudio.play();
            updatePlayerStats(true);
            quesBarImg.src = "Graphics/QuesBarGreen.png";
            const previousIndex = chain + 1;
            document.querySelectorAll(".bar").forEach(bar => {
                bar.style.transition = "transform 800ms ease-in";
            });
            applySprite(bars[previousIndex], "blue");
            bars[previousIndex].div.classList.remove("active");

            const timer = setTimeout(() => {
                moveBarToStack(previousIndex);
            }, 0);
            moveTimers.push(timer);

            chain++;
            if(chain >= numOfPlayers) chain = numOfPlayers;
            //updateDB({ current_chain: chain });
            saveRounds();
            twlChannel.send({
                type: 'broadcast',
                event: 'control_event',
                payload: { action: 'SYNC_STATS', payload: conf.playerStats }
            });
            twlChannel.send({
                type: 'broadcast',
                event: 'control_event',
                payload: { action: 'SYNC_CHAIN', payload: chain }
            });
            const maxValue = values[numOfPlayers];

            // AUTO BANK
            if ((autoBank && (chain >= numOfPlayers || bank + values[chain] >= maxValue))) {
                setTimeout(() => {
                    winAudio.currentTime = 0;
                    winAudio.play().catch(() => {});
                    setTimeout(() => {
                        isPaused = true;
                        quesAudio.pause();
                    }, 500);
                    runChain();
                    chain = 0;
                    quesBarImg.src = "Graphics/QuesBar.png";
                }, 1000);
            }
            if(chain < numOfPlayers) {
                stopSprite(bars[chain], "blue");
                bars[chain + 1].div.classList.add("active");
                if(bars[chain + 1].div.classList.contains("active"))changeColorBar(chain + 1, "yellow");
            } else {
                bars[chain].div.classList.remove("active");
                changeColorBar(chain, "blue");
            }
            const newActive = bars[chain + 1].div;
            newActive.style.removeProperty("--move-y");
            newActive.style.removeProperty("transform");
            newActive.offsetHeight;
        }
        closeMediaWipe();
    }
    if (action === 'WRONG') {
        addPlayerTime();
        let conf = dbCache.weakestlink_config || {};
        historySnapshot = {
            chain: chain,
            playerStats: JSON.parse(JSON.stringify(conf.playerStats || [])),
            bank: conf.bank || 0
        };
        if(chain !== 0) resetBars();
        bars.forEach((bar, index) => {
            if (index === 0) return;
            if (bar.div) {
                bar.div.classList.remove("active");
            } else if (bar.classList) {
                bar.classList.remove("active");
            }
            bar.targetColor = "";
            changeColorBar(index, "blue");
        });
        setTimeout(() => {
            bars[1].div.classList.add("active");
            if(bars[1].div.classList.contains("active"))changeColorBar(1, "yellow");
        }, 800);
        updatePlayerStats(false);
        wrongAudio.currentTime = 0;
        wrongAudio.play().catch(() => {});
        quesBarImg.src = "Graphics/QuesBarRed.png";
        chain = 0;
        //updateDB({ current_chain: chain });
        saveRounds();
        twlChannel.send({
            type: 'broadcast',
            event: 'control_event',
            payload: { action: 'SYNC_STATS', payload: conf.playerStats }
        });
        twlChannel.send({
            type: 'broadcast',
            event: 'control_event',
            payload: { action: 'SYNC_CHAIN', payload: 0 }
        });
        closeMediaWipe();
    }
    if (action === 'BANK') {
        let conf = dbCache.weakestlink_config || {};
        historySnapshot = {
            chain: chain,
            playerStats: JSON.parse(JSON.stringify(conf.playerStats || [])),
            bank: conf.bank || 0
        };
        bankAudio.currentTime = 0;
        bankAudio.play();
        if ((limitCash && bank + values[chain] >= values[numOfPlayers]) || (chain >= numOfPlayers)) {
            winAudio.currentTime = 0;
            winAudio.play().catch(() => {});
            setTimeout(() => {
                isPaused = true;
                quesAudio.pause();
            }, 500);
        }
        console.log("Cong banked cho Player " + conf.currentPlayer);
        const currentPlayer = conf.currentPlayer;
        let amount = values[chain];
        if (limitCash) {
            if(conf.bank + values[chain] >= values[numOfPlayers]) amount = values[numOfPlayers] - conf.bank;
        }
        if(!conf.playerStats) conf.playerStats = [];
        if(!conf.playerStats[currentPlayer]) conf.playerStats[currentPlayer] = {money: 0}
        conf.playerStats[currentPlayer].money += amount;
        conf.bank += amount;
        dbCache.weakestlink_config = conf;
        dbCache.lockStats = Date.now(); // Kích hoạt khóa bảo vệ
        saveRounds(); // Bắt buộc lưu ngay lập tức
        twlChannel.send({
            type: 'broadcast',
            event: 'control_event',
            payload: { action: 'SYNC_STATS', payload: conf.playerStats }
        });
        runChain();
        twlChannel.send({
            type: 'broadcast',
            event: 'control_event',
            payload: { action: 'SYNC_CHAIN', payload: 0 }
        });
        bars.forEach((bar, index) => {
            if (index === 0) return;
            if (bar.div) {
                bar.div.classList.remove("active");
            } else if (bar.classList) {
                bar.classList.remove("active");
            }
            bar.targetColor = "";
            changeColorBar(index, "blue");
        });
        setTimeout(() => {
            changeColorBar(0, "black");
            console.log("Bar 0 chay hieu ung");
        }, 400);
        setTimeout(() => {
            bars[1].div.classList.add("active");
            if(bars[1].div.classList.contains("active")) changeColorBar(1, "yellow");
        }, 800);
        quesBarImg.src = "Graphics/QuesBar.png";
    }
    if (action === 'SHOW_Q') {
        document.getElementById("quesBar").style.display = "block";
        document.getElementById("timeBar").style.display = "block";
        document.getElementById("quesBar").classList.remove("fade", "hidden-opacity");
        document.getElementById("timeBar").classList.remove("fade", "hidden-opacity");
        if (timeLimit <= 150 && timeLimit % 10 === 0 && timeLimit >= 90) {
            quesAudio.src = `Sounds/${timeLimit}s.mp3`;
            quesAudio.currentTime = 0;
            quesAudio.play();
        } 
        else {
            start.src = timeLimit < 120 ? "Sounds/StartTheClock2.mp3" : "Sounds/StartTheClock.mp3";
            start.volume = 0.7;
            quesAudio.src = "Sounds/180s.mp3";
            quesAudio.currentTime = 180 + 0.74 - timeLimit; start.play();
            setTimeout(() => {
                quesAudio.play();
            }, 740);
        }
        showQuestion();
        showTimeBar();
        playerTurnStart = performance.now();
        isPaused = false;
        if(chain === 0) {
            stopSprite(bars[1], "yellow");
            applySprite(bars[1], "yellow");
            bars[1].div.classList.add("active");
        }
    }
    if (action === 'NEXT_Q') {
        nextQuestion();
        nextPlayer();
        const qText = getQuestionByIndex(currentQ + 1 + 36 * currentRound);
        document.getElementById("quesText").innerText = qText;
        fitExactly2Lines(qText);
        historySnapshot = null;
        quesBarImg.src = "Graphics/QuesBar.png";
        closeMediaWipe();
    }
    if (action === 'PREV_Q') {
        previousQuestion();
        const qText = getQuestionByIndex(currentQ + 1 + 36 * currentRound);
        document.getElementById("quesText").innerText = qText;
        fitExactly2Lines(qText);
        historySnapshot = null;
        quesBarImg.src = "Graphics/QuesBar.png";
        closeMediaWipe();
    }
    if (action === 'PAUSE') {
        isPaused = !isPaused;
        if(quesAudio.paused) {
            pause2Audio.currentTime = 0;
            pause2Audio.play();
            setTimeout(() => {
                quesAudio.play();
            }, 500);
        } else {
            pauseAudio.currentTime = 0;
            pauseAudio.play();
            setTimeout(() => {
                quesAudio.pause();
            }, 500);
        }
    }
    if (action === 'TOGGLE_TIME') {
        document.getElementById("timeBar").classList.add("fade");
        document.getElementById("timeBar").classList.toggle("hidden-opacity");
    }
    if (action === 'TOGGLE_HIDE') {
        isGlobalHidden = !isGlobalHidden;
        const mediaWrapper = document.getElementById("mediaWrapper");
        
        if (isGlobalHidden) {
            document.body.classList.add("global-hidden");
            document.getElementById("quesBar").classList.add("fade", "hidden-opacity");
            document.getElementById("timeBar").classList.add("fade", "hidden-opacity");
            if (mediaWrapper) mediaWrapper.style.opacity = "0"; // Làm mờ ảnh
        } else {
            document.body.classList.remove("global-hidden");
            document.getElementById("quesBar").classList.remove("hidden-opacity");
            document.getElementById("timeBar").classList.remove("hidden-opacity");
            if (mediaWrapper) mediaWrapper.style.opacity = "1"; // Hiện lại ảnh
        }
    }
    if (action === 'NEXT_ROUND') {
        let currentConf = dbCache.weakestlink_config || {};
        
        // 1. Cập nhật rounds từ dbCache để đảm bảo mới nhất
        rounds = currentConf.rounds || {};
        
        // 2. Chuyển đổi Object rounds sang mảng các key để kiểm tra độ dài đúng
        const roundKeys = Object.keys(rounds);
        
        // 3. Kiểm tra vòng tiếp theo
        if (currentRound < roundKeys.length - 1) {
            currentRound++;
            updateDB({current_round: currentRound});
            twlChannel.send({
                type: 'broadcast',
                event: 'control_event',
                payload: { action: 'SYNC_ROUND', payload: currentRound }
            });
        }
        
        currentQ = 0;
        chain = 0;
        
        // Reset thống kê người chơi
        currentConf.playerStats = Array.from({ length: numOfPlayers }, () => ({
            correct: 0, total: 0, money: 0, time: 0, vote: 0
        }));
        dbCache.weakestlink_config = currentConf;

        // Cập nhật giao diện nút vòng chơi
        document.querySelectorAll(".roundBtn").forEach(b => b.classList.remove("active"));
        document.querySelector(`.roundBtn[data-round="${currentRound}"]`)?.classList.add("active");
        
        // 4. Lấy dữ liệu vòng tiếp theo an toàn
        const roundKey = String(currentRound + 1);
        let rawValues = rounds[roundKey]?.values || {};
        
        // 5. Build lại mảng values chuẩn cho Bar
        values = [0]; 
        for(let i = 1; i <= 9; i++) {
            // Kiểm tra cả key chuỗi và số
            values[i] = Number(rawValues[String(i)] || rawValues[i] || 0);
        }

        // 6. Cập nhật thời gian
        timeLimit = Number(rounds[roundKey]?.time || 180);
        timeLeft = timeLimit;
        
        // Reset giao diện
        resetBars();
        createBars();
        saveRounds();
        quesBarImg.src = "Graphics/QuesBar.png";
        document.getElementById("quesBar").style.display = "none";
        document.getElementById("timeBar").style.display = "none";
        clearInterval(timerInterval);
        quesAudio.pause();
        quesAudio.currentTime = 0;
    }
    if (action === 'RESET_UI') {
        currentQ = 0;
        chain = 0;
        let currentConf = dbCache.weakestlink_config || {};
        currentConf.playerStats = Array.from({ length: numOfPlayers }, () => ({
            correct: 0, total: 0, money: 0, time: 0, vote: 0
        }));
        dbCache.weakestlink_config = currentConf;
        document.querySelectorAll(".roundBtn").forEach(b => b.classList.remove("active"));
        document.querySelector(`.roundBtn[data-round="${currentRound}"]`)?.classList.add("active");
        const roundKey = String(currentRound + 1);
        let rawValues = rounds?.[roundKey]?.values || {};
        values = [];
        values[0] = 0;
        for(let i = 1; i <= 9; i++) {
            values[i] = rawValues[String(i)] || 0;
        }
        timeLimit = rounds?.[roundKey]?.time || 180;
        timeLeft = timeLimit;
        resetBars();
        createBars();
        saveRounds();
        quesBarImg.src = "Graphics/QuesBar.png";
        document.getElementById("quesBar").style.display = "none";
        document.getElementById("timeBar").style.display = "none";
        clearInterval(timerInterval);
        quesAudio.pause();
        quesAudio.currentTime = 0;
    }
    if (action === 'SCREEN_VOTING') {
        let conf = dbCache.weakestlink_config || {};
        conf.screen = "vote";
        dbCache.weakestlink_config = conf;
        dbCache.showStatsBoard = true;
        saveRounds();
        twlChannel.send({
            type: 'broadcast',
            event: 'control_event',
            payload: { action: 'SYNC_SCREEN', payload: 'vote' }
        });
        isGlobalHidden = true;
        document.body.classList.add("global-hidden");
    }
    if (action === 'SCREEN_GAME') {
        let conf = dbCache.weakestlink_config || {};
        conf.screen = "game";
        dbCache.weakestlink_config = conf;
        dbCache.showStatsBoard = false;
        saveRounds();
        twlChannel.send({
            type: 'broadcast',
            event: 'control_event',
            payload: { action: 'SYNC_SCREEN', payload: 'game' }
        });
        isGlobalHidden = false;
        document.body.classList.remove("global-hidden");
    }
    if (action === 'SCREEN_FINAL') {
        let conf = dbCache.weakestlink_config || {};
        conf.screen = "final";
        dbCache.weakestlink_config = conf;
        saveRounds();
        twlChannel.send({
            type: 'broadcast',
            event: 'control_event',
            payload: { action: 'SYNC_SCREEN', payload: 'final' }
        });
        document.body.classList.add("global-hidden");
        saveRounds();
        window.location.href = "FinalRound.html";
    }
    if (action === 'UNDO_ANSWER') {
        if (!historySnapshot) {
            console.log("Không có hành động ĐÚNG/SAI nào gần đây để hoàn tác!");
            return;
        }
        let conf = dbCache.weakestlink_config || {};
        chain = historySnapshot.chain;
        bank = historySnapshot.bank;
        conf.playerStats = JSON.parse(JSON.stringify(historySnapshot.playerStats));
        conf.bank = bank;
        dbCache.weakestlink_config = conf;
        dbCache.lockStats = Date.now();
        resetBars(); 
        quesBarImg.src = "Graphics/QuesBar.png";
        document.querySelectorAll(".bar").forEach(bar => {
            bar.dataset.origTrans = bar.style.transition; 
            bar.style.transition = "none";
        });
        void document.body.offsetHeight;
        for (let i = 1; i <= chain; i++) {
            if (bars[i]) {
                bars[i].div.classList.remove("active");
                changeColorBar(i, "blue");
                moveBarToStack(i); 
            }
        }
        bars[0].div.valueText.innerText = formatMoney((conf.bank).toLocaleString("en-US"));
        setTimeout(() => {
            document.querySelectorAll(".bar").forEach(bar => {
                bar.style.transition = bar.dataset.origTrans || "";
            });
            if (chain < numOfPlayers) {
                bars[chain + 1].div.classList.add("active");
                if(bars[chain + 1].div.classList.contains("active")) changeColorBar(chain + 1, "yellow");
                if (bars[chain + 1].div) {
                    bars[chain + 1].div.style.transform = "";
                    bars[chain + 1].div.style.bottom = ""; 
                    // Nếu code của bạn dùng margin để bay thì có thể bỏ comment dòng dưới:
                    // bars[chain + 1].div.style.marginBottom = ""; 
                }
            } else {
                changeColorBar(chain, "blue");
            }
        }, 50);
        saveRounds();
        twlChannel.send({
            type: 'broadcast',
            event: 'control_event',
            payload: { action: 'SYNC_STATS', payload: conf.playerStats }
        });
        twlChannel.send({
            type: 'broadcast',
            event: 'control_event',
            payload: { action: 'SYNC_CHAIN', payload: chain }
        });
        historySnapshot = null;
    }
    if (action === 'PLAY_SOUND') {
        playRemoteAudio(payload.fileName, payload.volume, payload.type);
    }
    if (action === 'STOP_SOUND') {
        stopRemoteAudio(payload.fileName);
    }
}
const remoteAudios = {};

function playRemoteAudio(fileName, volume, type) {
    // Xóa bài cũ nếu đang phát dở
    if (remoteAudios[fileName]) {
        remoteAudios[fileName].pause();
        remoteAudios[fileName].currentTime = 0;
    }
    
    const audio = new Audio(`Sounds/${fileName}.${type}`);
    audio.volume = volume;
    remoteAudios[fileName] = audio;

    audio.play().catch(e => console.error("Lỗi phát nhạc từ Broadcast:", e));

    // Báo về Controller khi nhạc chạy xong
    audio.addEventListener('ended', () => {
        delete remoteAudios[fileName];
        twlChannel.send({
            type: 'broadcast',
            event: 'control_event',
            payload: { action: 'SOUND_ENDED', payload: { fileName } }
        });
    });
}

function stopRemoteAudio(fileName) {
    if (remoteAudios[fileName]) {
        remoteAudios[fileName].pause();
        remoteAudios[fileName].currentTime = 0;
        delete remoteAudios[fileName];
    }
}
// Bắt phím cứng trên bàn phím (Giữ tính năng cũ)
document.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k === "i") handleAction('TOGGLE_CONFIG');
    if (k === "s") handleAction('START');
    if (k >= "1" && k <= "9") handleAction('SELECT_PLAYER', Number(k));
    if (k === "r") handleAction('CORRECT');
    if (k === "w") handleAction('WRONG');
    if (k === "b") handleAction('BANK');
    if (k === "q") handleAction('SHOW_Q');
    if (k === "n") handleAction('NEXT_Q');
    if (k === "j") handleAction('PREV_Q');
    if (k === "p") handleAction('PAUSE');
    if (k === "c") handleAction('TOGGLE_TIME');
    if (k === "e") handleAction('TOGGLE_HIDE');
    if (k === "m") handleAction('NEXT_ROUND');
    if (e.key === "ArrowUp") handleAction('SCREEN_VOTING');
    if (e.key === "ArrowDown") handleAction('SCREEN_GAME');
    if (e.key === "ArrowRight") handleAction('SCREEN_FINAL');
});

// Lắng nghe tín hiệu không dây từ Controller.html
const twlChannel = supabaseClient.channel('twl_control');

// Lắng nghe tín hiệu và BẮT BUỘC Subscribe
twlChannel.on('broadcast', { event: 'control_event' }, (event) => {
        // Lấy dữ liệu từ event.payload của Supabase
        const { action, payload } = event.payload;
        handleAction(action, payload);
    })
    .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
            console.log('Normal Graphics đã kết nối thành công với Supabase Realtime!');
        }
    });

// ==========================================
// 4. STORAGE VÀ NÚT BẤM PHỤ TRONG conf
// ==========================================
window.addEventListener("storage", (e) => {
    if (e.key === "questionsData") {
        showQuestion(); // Tự động gọi lại hàm thông minh ở trên để render
    }
});

window.addEventListener("load", () => {
    document.getElementById("saveBankBtn").onclick = () => {
        const totalBankInput = document.getElementById("totalBankInput"); const bankInput = document.getElementById("bankInput");
        totalBank = Number(totalBankInput.value) || 0; bank = Number(bankInput.value) || 0;
        totalBank += bank; bank = 0; totalBankInput.value = totalBank; bankInput.value = bank;
        saveRounds(); createBars();
    };
    const playerInput = document.getElementById("numPlayersInput");
    playerInput.addEventListener("keydown", (e) => { if (e.key !== "ArrowUp" && e.key !== "ArrowDown" && e.key !== "Tab") e.preventDefault(); });
    playerInput.addEventListener("paste", (e) => e.preventDefault());
    playerInput.addEventListener("wheel", (e) => e.preventDefault());
});