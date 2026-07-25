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
    if (payload.final_score_p1 !== undefined || 
        payload.final_q_states_p1 !== undefined || 
        payload.final_current_player !== undefined ||
        payload.final_current_turn !== undefined ||
        payload.current_q !== undefined) {
        
        twlChannel.send({
            type: 'broadcast',
            event: 'control_event',
            payload: { 
                action: 'SYNC_FINAL_DB', 
                payload: {
                    // Nếu payload có dữ liệu mới thì lấy, không thì lấy biến hiện tại đang lưu ở Final.js
                    final_score_p1: payload.final_score_p1 !== undefined ? payload.final_score_p1 : leftCorrect,
                    final_score_p2: payload.final_score_p2 !== undefined ? payload.final_score_p2 : rightCorrect,
                    final_q_states_p1: payload.final_q_states_p1 || leftNums,
                    final_q_states_p2: payload.final_q_states_p2 || rightNums,
                    final_current_player: payload.final_current_player !== undefined ? payload.final_current_player : (curPlayer + 1),
                    final_current_turn: payload.final_current_turn !== undefined ? payload.final_current_turn : dbCache.curQPlayer,
                    round_sd: payload.round_sd !== undefined ? payload.round_sd : roundSD,
                    current_q: payload.current_q !== undefined ? payload.current_q : currentQ
                }
            }
        });
    }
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
    if (data.questions && Object.keys(data.questions).length > 0) {
        dbCache.questionsData = data.questions;
    }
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
    config.prefix = data.currency_prefix;
    config.rounds = data.rounds_config;
    config.screen = data.game_phase;
    config.suffix = data.currency_suffix;
    config.totalBank = data.total_bank;
    
    dbCache.weakestlink_config = config;
    if (typeof setPlayerNames === "function") {
        playerNameLeft = config.finalPlayer1 || "PLAYER 1";
        playerNameRight = config.finalPlayer2 || "PLAYER 2";
        setPlayerNames(playerNameLeft, playerNameRight);
    }
}

async function fetchSupabaseState() {
    const { data, error } = await supabaseClient.from('twl_state').select('*').eq('id', 1).single();
    if (data && !error) {
        updateDbCache(data);
        if (typeof updateChainUI === 'function') updateChainUI();
        if (typeof renderFinalDots === 'function') renderFinalDots();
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
const BLUE_TOTAL = 25;
const yellowSpriteFrames = [];
const YELLOW_TOTAL = 25;
const greenSpriteFrames = [];
const GREEN_TOTAL = 30;
const redSpriteFrames = [];
const RED_TOTAL = 30;
const blackSpriteFrames = [];
const BLACK_TOTAL = 25;
for (let i = 0; i < BLUE_TOTAL; i++) {
    const num = String(i).padStart(5, "0");
    const img = new Image();
    img.src = `Graphics/SpriteBlue2/Blue2_${num}.png`;
    blueSpriteFrames.push(img);
}
for (let i = 0; i < YELLOW_TOTAL; i++) {
    const num = String(i).padStart(5, "0");
    const img = new Image();
    img.src = `Graphics/SpriteYellow2/Yellow2_${num}.png`;
    yellowSpriteFrames.push(img);
}
for (let i = 0; i < GREEN_TOTAL; i++) {
    const num = String(i).padStart(5, "0");
    const img = new Image();
    img.src = `Graphics/SpriteGreen/Green_${num}.png`;
    greenSpriteFrames.push(img);
}
for (let i = 0; i < RED_TOTAL; i++) {
    const num = String(i).padStart(5, "0");
    const img = new Image();
    img.src = `Graphics/SpriteRed/Red_${num}.png`;
    redSpriteFrames.push(img);
}
for (let i = 0; i < BLACK_TOTAL; i++) {
    const num = String(i).padStart(5, "0");
    const img = new Image();
    img.src = `Graphics/SpriteBlack2/Black2_${num}.png`;
    blackSpriteFrames.push(img);
}
const h2hsting = new Audio("Sounds/H2HSting.mp3");
h2hsting.loop = false;   // nếu muốn nhạc chạy liên tục
h2hsting.volume = 0.3;    // chỉnh âm lượng nếu cần (0 → 1)
const quesAudio = new Audio("Sounds/H2HBed.mp3");
quesAudio.loop = false;   // nếu muốn nhạc chạy liên tục
quesAudio.volume = 0.3;    // chỉnh âm lượng nếu cần (0 → 1)
const ques2Audio = new Audio("Sounds/SDBed.mp3");
ques2Audio.loop = false;   // nếu muốn nhạc chạy liên tục
ques2Audio.volume = 1;    // chỉnh âm lượng nếu cần (0 → 1)
const stingAudio = new Audio("Sounds/SDSting.mp3");
stingAudio.loop = false;   // nếu muốn nhạc chạy liên tục
stingAudio.volume = 0.4;    // chỉnh âm lượng nếu cần (0 → 1)
const winAudio = new Audio("Sounds/Winner2.mp3");
winAudio.loop = false;   // nếu muốn nhạc chạy liên tục
winAudio.volume = 0.3;    // chỉnh âm lượng nếu cần (0 → 1)
const correct = new Audio("Sounds/Correct.mp3");
correct.loop = false;   // nếu muốn nhạc chạy liên tục
correct.volume = 0.4;    // chỉnh âm lượng nếu cần (0 → 1)
const wrong = new Audio("Sounds/Wrong.mp3");
wrong.loop = false;   // nếu muốn nhạc chạy liên tục
wrong.volume = 0.3;    // chỉnh âm lượng nếu cần (0 → 1)
const swoosh = new Audio("Sounds/Swoosh.mp3");
swoosh.loop = false;   // nếu muốn nhạc chạy liên tục
swoosh.volume = 0.4;    // chỉnh âm lượng nếu cần (0 → 1)

const config = dbCache.weakestlink_config || {};
const leftCol = document.querySelector(".column.left");
const rightCol = document.querySelector(".column.right");
let activeBar = null;
let init = "H";
let playerNameLeft = config.finalPlayer1 || "PLAYER 1";
let playerNameRight = config.finalPlayer2 || "PLAYER 2";
let isPanelOpen = false;
let currentQ = 0;
let roundSD = config.finalMaxTurn + 1 || 6;
let questions = [];
let leftNums = dbCache.leftNums || Array(getFinalMaxTurn()).fill(1);
let rightNums = dbCache.rightNums || Array(getFinalMaxTurn()).fill(1);
let leftCorrect = parseInt(dbCache.leftCorrect) || 0;
let rightCorrect = parseInt(dbCache.rightCorrect) || 0;
let curPlayer = 0;
let activeTurnIndex = 0;
const quesBarImg = document.querySelector("#quesBar img");

function getFinalMaxTurn() {
    const currentConf = dbCache.weakestlink_config || {};
    return parseInt(currentConf.finalMaxTurn) || 5;
}
function applySprite(barObj, color) {
    let frame = 0;
    let lastTime = Date.now();
    barObj.isPlayingSprite = true;
    function loop() {
        if (!barObj.isPlayingSprite) return;
        const currentTime = Date.now();
        if (currentTime - lastTime >= 30) {
            if(color === "blue") barObj.img.src = blueSpriteFrames[frame].src;
            else if(color === "yellow") barObj.img.src = yellowSpriteFrames[frame].src;
            else if(color === "black") barObj.img.src = blackSpriteFrames[frame].src;
            else if(color === "green") barObj.img.src = greenSpriteFrames[frame].src;
            else if(color === "red") barObj.img.src = redSpriteFrames[frame].src;
            frame++;
            lastTime = currentTime; // Cập nhật lại mốc thời gian sau khi vẽ xong 1 frame
        }
        if(color === "blue") {
            if (frame < BLUE_TOTAL) {
                barObj.spriteTimer = requestAnimationFrame(loop);
            } else{
                barObj.isPlayingSprite = false;
                barObj.img.src = blueSpriteFrames[BLUE_TOTAL - 1].src;
            }
        } else if(color === "yellow") {
            if (frame < YELLOW_TOTAL) {
                barObj.spriteTimer = requestAnimationFrame(loop);
            } else{
                barObj.isPlayingSprite = false;
                barObj.img.src = yellowSpriteFrames[YELLOW_TOTAL - 1].src;
            }
        } else if(color === "black") {
            if (frame < BLACK_TOTAL) {
                barObj.spriteTimer = requestAnimationFrame(loop);
            } else{
                barObj.isPlayingSprite = false;
                barObj.img.src = blackSpriteFrames[BLACK_TOTAL - 1].src;
            }
        }  else if(color === "green") {
            if (frame < GREEN_TOTAL) {
                barObj.spriteTimer = requestAnimationFrame(loop);
            } else{
                barObj.isPlayingSprite = false;
                barObj.img.src = greenSpriteFrames[GREEN_TOTAL - 1].src;
            }
        } else if(color === "red") {
            if (frame < RED_TOTAL) {
                barObj.spriteTimer = requestAnimationFrame(loop);
            } else{
                barObj.isPlayingSprite = false;
                barObj.img.src = redSpriteFrames[RED_TOTAL - 1].src;
            }
        }
    }
    loop();
}
function stopSprite(barObj, color) {
    barObj.isPlayingSprite = false;
    if(color === "blue") barObj.img.src = blueSpriteFrames[BLUE_TOTAL - 1].src;
    if(color === "yellow") barObj.img.src = yellowSpriteFrames[YELLOW_TOTAL - 1].src;
    if(color === "black") barObj.img.src = blackSpriteFrames[BLACK_TOTAL - 1].src;
    if(color === "green") barObj.img.src = greenSpriteFrames[GREEN_TOTAL - 1].src;
    if(color === "red") barObj.img.src = redSpriteFrames[RED_TOTAL - 1].src;
}
function changeColorBar(barObj, color) {
    if (!barObj) return;
    barObj.isPlayingSprite = false;
    cancelAnimationFrame(barObj.spriteTimer);
    applySprite(barObj, color);
}
function openPanel() {
    const panel = document.getElementById("playerPanel");
    panel.classList.remove("hidden");
    isPanelOpen = true;

    // fill dữ liệu cũ
    document.getElementById("leftNameInput").value = config.finalPlayer1;
    document.getElementById("rightNameInput").value = config.finalPlayer2;
}

function savePlayers() {
    const left = document.getElementById("leftNameInput").value.trim();
    const right = document.getElementById("rightNameInput").value.trim();

    if (left) config.finalPlayer1 = left;
    if (right) config.finalPlayer2 = right;

    updateDB({
        final_players: { 
            "1": config.finalPlayer1, 
            "2": config.finalPlayer2 
        }
    });

    setPlayerNames(config.finalPlayer1, config.finalPlayer2);

    document.getElementById("playerPanel").classList.add("hidden");
    isPanelOpen = false;
}
function getIndexFromUI(column) {
    const bars = column.querySelectorAll(".bar");
    for (let i = 1; i < bars.length; i++) {
        const img = bars[i].querySelector("img");
        if (img && (img.src.includes("Blue2") || img.src.includes("SpriteBlue2"))) {
            return i - 2;
        }
    }
    return getFinalMaxTurn() - 1;
}
function updatePlayerState(side, value) {
    let index;

    if (side === "left") {
        index = getIndexFromUI(leftCol);
        if (index > getFinalMaxTurn() - 1) return;

        leftNums[index] = value;
        dbCache.leftNums = leftNums;
        //updateDB({ final_q_states_p1: leftNums });
    } else {
        index = getIndexFromUI(rightCol);
        if (index > getFinalMaxTurn() - 1) return;

        rightNums[index] = value;
        dbCache.rightNums = rightNums;
        //updateDB({ final_q_states_p2: rightNums });
    }
}
function getActiveSide() {
    if (rightCol.classList.contains("dim")) return "left";
    if (leftCol.classList.contains("dim")) return "right";
    return null;
}
function getActiveIndex(side) {
    const nums = (side === "left") ? leftNums : rightNums;
    for (let i = 0; i < nums.length; i++) {
        if (nums[i] === 1) return i;
    }
    return getFinalMaxTurn() - 1;
}
function getQuestionByIndex(index) {
    const data = dbCache.questionsData || {};

    if (!data[index] || !data[index].q) {
        return "Chưa có câu hỏi thứ " + index;
    }

    return data[index].q;
}

function showQuestion() {
    const el = document.getElementById("quesText");
    const quesBar = document.getElementById("quesBar");
    const qText = getQuestionByIndex(currentQ + 289);

    // 1. Dọn dẹp Khung chứa Media cũ (nếu có)
    const oldWrapper = document.getElementById("mediaWrapper");
    if (oldWrapper) oldWrapper.remove();

    const imgMatch = qText.match(/\[img:\s*(.*?)\s*\]/i);
    const vidMatch = qText.match(/\[vid:\s*(.*?)\s*\]/i);

    if (imgMatch || vidMatch) {
        let cleanText = qText.replace(/\[img:\s*(.*?)\s*\]/gi, '').replace(/\[vid:\s*(.*?)\s*\]/gi, '').trim();

        // KHUNG TÀNG HÌNH BAO NGOÀI (Cùng tọa độ với QuesBar, không bị zoom)
        let mediaWrapper = document.createElement("div");
        mediaWrapper.id = "mediaWrapper";
        mediaWrapper.style.cssText = "position: absolute; left: 50%; top: 75%; width: clamp(500px, 50vw, 900px); transform: translateX(-50%); z-index: 10; pointer-events: none; transition: opacity 0.2s ease;";

        // CỤM CHỨA KHUNG ĐỒ HỌA + ẢNH CÂU HỎI (Thiết lập hiệu ứng clip-path lúc sinh ra)
        let mediaBox = document.createElement("div");
        mediaBox.style.cssText = "position: absolute; left: 0px; top: -190px; width: 320px; height: 240px; display: flex; align-items: center; justify-content: center; clip-path: inset(0 50% 0 50%); transition: clip-path 0.7s cubic-bezier(0.25, 1, 0.5, 1);";

        // 1. Ảnh Đồ họa nền (Graphics/Image.png)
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

        // Ép cố định kích thước Width và Height, cho phép bóp méo ảnh (object-fit: fill)
        mediaElement.style.cssText = "position: relative; z-index: 2; width: 310px; height: 182px; border-radius: 8px; object-fit: fill; pointer-events: auto;";

        // Lồng các thành phần
        mediaBox.appendChild(frameBg);
        mediaBox.appendChild(mediaElement);
        mediaWrapper.appendChild(mediaBox);
        document.body.appendChild(mediaWrapper); // Gắn thẳng vào body thay vì quesBar

        // KÍCH HOẠT HIỆU ỨNG WIPE BUNG RA SAU 50ms
        setTimeout(() => {
            if(mediaBox) mediaBox.style.clipPath = "inset(0 0 0 0)";
        }, 50);

        el.innerText = cleanText;
        fitExactly2Lines(cleanText);
    } else {
        el.innerText = qText;
        fitExactly2Lines(qText);
    }

    updateDB({
        current_q: currentQ
    });
    quesBar.classList.remove("show", "hidden-opacity");
    void quesBar.offsetWidth; // Ép trình duyệt load lại layout
    quesBar.classList.add("show");
}

function hideQuestion() {
    const el = document.getElementById("quesBar");
    el.classList.remove("fadeOut");
    el.classList.remove("hidden-opacity");
    requestAnimationFrame(() => {
        el.classList.toggle("fadeOut");
    });
}
// Hàm đóng khung ảnh/video chung kết với hiệu ứng wipe ngược từ 2 bên vào giữa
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
    const el = document.getElementById("quesBar");
    el.classList.remove("fadeOut");
    el.classList.add("show");

    currentQ++;
    if(currentQ >= 100) currentQ = 99;
    showQuestion();
}

function setPlayerNames(leftName, rightName) {
    const leftBar = document.querySelector(".column.left .bar:first-child .name");
    const rightBar = document.querySelector(".column.right .bar:first-child .name");
    if (leftBar) leftBar.innerText = leftName;
    if (rightBar) rightBar.innerText = rightName;

    updateBlackTextFit(); // cập nhật lại fit chữ
}

function resetAll() {
    document.querySelectorAll(".column .bar").forEach(bar => {
        const barObj = bar.barObj;
        if (!barObj) return; 
        const src = barObj.img.src || "";
        if (bar.querySelector(".name")) {
            stopSprite(barObj, "black");
            return; 
        }
        if (src.includes("Yellow") || src.includes("Red") || src.includes("Green")) {
            return; 
        }
        stopSprite(barObj, "blue");
    });
    leftCol.classList.remove("dim");
    rightCol.classList.remove("dim");
    setPlayerNames(playerNameLeft, playerNameRight);
}
function resetColumn(column) {
    const domBars = column.querySelectorAll(".bar");
    for (let i = 1; i < domBars.length; i++) {
        if (domBars[i].barObj) {
            stopSprite(domBars[i].barObj, "blue");
        }
        const text = domBars[i].querySelector(".value");
        if (text) text.style.opacity = "1";
    }
}
function renderColumns() {
    const columns = document.querySelectorAll(".column");
    columns.forEach(col => {
        col.innerHTML = ""; 
        
        // Thanh tên
        const nameBar = document.createElement("div");
        nameBar.className = "bar";
        nameBar.innerHTML = `<img><span2 class="name"></span2>`;
        const nameBarObj = { div: nameBar, img: nameBar.querySelector("img") };
        nameBar.barObj = nameBarObj; // 👈 BẮT BUỘC PHẢI CÓ DÒNG NÀY
        applySprite(nameBarObj, "black");
        col.appendChild(nameBar);
        
        // Chế độ S (Sudden Death)
        if (init === "S") {
            const newBar = document.createElement("div");
            newBar.className = "bar";
            newBar.innerHTML = `<img><span class="value">${roundSD}</span>`;
            const newbarObj = { div: newBar, img: newBar.querySelector("img") };
            newBar.barObj = newbarObj; // 👈 BẮT BUỘC PHẢI CÓ DÒNG NÀY
            applySprite(newbarObj, "blue");
            col.appendChild(newBar);
            return;
        }
        
        // Chế độ H (Head to Head)
        if (init === "H"){
            const maxTurn = getFinalMaxTurn();
            for (let i = 1; i <= maxTurn; i++) {
                const bar = document.createElement("div");
                bar.className = "bar";
                bar.innerHTML = `<img><span class="value">${i}</span>`;
                const barObj = { div: bar, img: bar.querySelector("img") };
                bar.barObj = barObj; // 👈 BẮT BUỘC PHẢI CÓ DÒNG NÀY
                applySprite(barObj, "blue");
                col.appendChild(bar);
            }
        }
    });
    updateBlackTextFit();
}

function hasOnlyNonPlayableBars() {
    // Nếu cả 2 bên không còn số 1 nào (nghĩa là đã chơi hết thanh bar)
    return !leftNums.includes(1) && !rightNums.includes(1);
}
function getNextBlueBar(column) {
    const bars = column.querySelectorAll(".bar");

    // bỏ bar name (index 0)
    for (let i = 1; i < bars.length; i++) {
        const img = bars[i].querySelector("img");

        if (img.src.includes("Blue2") || img.src.includes("Yellow2")) {
            return bars[i];
        }
    }

    return null;
}

function setYellow(bar) {
    if (!bar) return;
    if (activeBar && activeBar.barObj) {
        const oldImg = activeBar.querySelector("img");
        if (oldImg && oldImg.src.includes("Yellow2")) {
            changeColorBar(activeBar.barObj, "blue");
        }
    }
    changeColorBar(bar.barObj, "yellow");
    activeBar = bar;
}

function changeActive(color) {
    // Kiểm tra xem activeBar có tồn tại và đã gắn barObj chưa
    if (!activeBar || !activeBar.barObj) return;

    document.querySelectorAll(".bar img.pop").forEach(img => {
        img.classList.remove("pop");
    });
    
    // 🔴 ĐÂY LÀ DÒNG QUAN TRỌNG NHẤT: Bắt hệ thống chạy Sprite Đỏ/Xanh lá
    changeColorBar(activeBar.barObj, color);

    const img = activeBar.querySelector("img");
    if (!img) return;
    img.classList.remove("pop");
    void img.offsetWidth;
    img.classList.add("pop");

    const text = activeBar.querySelector(".value");
    if (text) {
        text.style.opacity = "0";
    }
}


function updateBlackTextFit() {
    const leftText = document.querySelector(".column.left .bar:first-child .name");
    const rightText = document.querySelector(".column.right .bar:first-child .name");

    const leftBox = document.querySelector(".column.left .bar:first-child");
    const rightBox = document.querySelector(".column.right .bar:first-child");

    if (leftText && leftBox) {
        fitWidth(leftText, 250);   // ✅ dùng width thật của bar
    }

    if (rightText && rightBox) {
        fitWidth(rightText, 250); // ✅ dùng width thật của bar
    }
}

function fitWidth(el, maxWidth) {
    el.style.whiteSpace = "nowrap";
    el.style.transformOrigin = "center"; 
    el.style.scale = "1 1"; 
    const currentWidth = el.scrollWidth;
    if (currentWidth > maxWidth) {
        const scaleRatio = maxWidth / currentWidth;
        el.style.scale = `${scaleRatio} 1`; 
    }
}

function fitExactly2Lines(text) {
    const el = document.getElementById("quesText");
    const width = el.clientWidth;
    const words = text.trim().split(" ");

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    

    const style = getComputedStyle(el);
    ctx.font = `${style.fontSize} ${style.fontFamily}`;

    // =========================
    // 1. THỬ FIT DÒNG 1 FULL
    // =========================
    let bestLine1 = "";
    let bestWidth = 0;
    let bestIndex = 0;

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

    const w1 = ctx.measureText(bestLine1).width;
    const w2 = ctx.measureText(line2).width;

    let useBalanced = false;

    // =========================
    // 2. NẾU 2 DÒNG KHÔNG ĐỦ
    // =========================
    if (w2 > width) {
        useBalanced = true;
    }

    // =========================
    // 3. CHIA ĐỀU 2 DÒNG (fallback chính)
    // =========================
    if (useBalanced) {
        let best = null;

        for (let i = 1; i < words.length; i++) {
            const l1 = words.slice(0, i).join(" ");
            const l2 = words.slice(i).join(" ");

            const w1b = ctx.measureText(l1).width;
            const w2b = ctx.measureText(l2).width;

            const maxW = Math.max(w1b, w2b);

            if (!best || maxW < best.maxW) {
                best = { l1, l2, w1: w1b, w2: w2b, maxW };
            }
        }

        bestLine1 = best.l1;
        line2 = best.l2;
    }

    // =========================
    // 4. RENDER
    // =========================
    el.innerHTML = `
        <div class="inner" id="inner">
            <div class="line">${bestLine1}</div>
            <div class="line">${line2}</div>
        </div>
    `;

    const inner = document.getElementById("inner");

    // =========================
    // 5. SCALE (CHỈ SAU KHI CHIA)
    // =========================
    const finalW1 = ctx.measureText(bestLine1).width;
    const finalW2 = ctx.measureText(line2).width;
    const maxFinal = Math.max(finalW1, finalW2);

    const scaleX = Math.min(1, width / maxFinal);
    inner.style.transform = `scaleX(${scaleX})`;

    // giữ spacing đẹp khi scale
    inner.style.gap = `${4 / scaleX}px`;
}

function fitQuestionText() {
    const el = document.getElementById("quesText");

    let fontSize = 42;
    el.style.fontSize = fontSize + "px";
    el.style.transform = "scaleX(1)";

    // giảm font trước
    while (el.scrollHeight > el.clientHeight && fontSize > 20) {
        fontSize -= 2;
        el.style.fontSize = fontSize + "px";
    }

    // nếu vẫn tràn → bóp ngang
    if (el.scrollHeight > el.clientHeight) {
        el.style.transform = "scaleX(0.9)";
    }
}
window.addEventListener("load", () => {
    renderColumns();
    updateBlackTextFit();
});
window.addEventListener("load", () => {
    document.querySelectorAll("#playerPanel input").forEach(input => {
        input.addEventListener("keydown", (e) => {
            e.stopPropagation();
        });
    });
});
window.addEventListener("storage", (e) => {
    if (e.key === "questionsData") {
        showQuestion();
    }
});
// ==========================================
// BỘ ĐIỀU KHIỂN TỔNG HỢP CHO FINAL ROUND
// ==========================================
function handleFinalAction(action, payload) {
    if (isPanelOpen && action !== 'FINAL_OPEN_PANEL') return;

    if (action === 'START') {
        document.body.classList.remove("fade-out");
        roundSD = Number(config.finalMaxTurn + 1);
        updateDB({ 
            round_sd: roundSD
        });
        if (init === "H") {
            h2hsting.currentTime = 0;
            h2hsting.play();
            quesAudio.currentTime = 0;
            quesAudio.play();
            stingAudio.currentTime = 0;
            stingAudio.pause();
            ques2Audio.currentTime = 0;
            ques2Audio.pause();
            currentQ = 0;
            leftNums = Array(getFinalMaxTurn()).fill(1);
            rightNums = Array(getFinalMaxTurn()).fill(1);
            leftCorrect = 0;
            rightCorrect = 0;
            updateDB({
                current_q: currentQ,
                final_q_states_p1: leftNums,
                final_score_p1: leftCorrect,
                final_q_states_p2: rightNums,
                final_score_p2: rightCorrect,
                final_current_turn: 0
            });
            
        } else {
            const lastIndex = Number(config.finalMaxTurn - 1);
            if (leftNums[lastIndex] !== 1 && rightNums[lastIndex] !== 1) {
                leftNums.shift();
                leftNums.push(1);
                rightNums.shift();
                rightNums.push(1);
                updateDB({
                    final_q_states_p1: leftNums,
                    final_q_states_p2: rightNums,
                    final_current_turn: roundSD
                });
            }
            stingAudio.currentTime = 0;
            stingAudio.play();
            ques2Audio.currentTime = 0;
            ques2Audio.play();
            setTimeout(() => { quesAudio.pause(); }, 500);
        }
        resetAll();
        renderColumns();
        setPlayerNames(playerNameLeft, playerNameRight);
        const columns = document.querySelectorAll(".column");
        columns.forEach(col => {
            const bars = col.querySelectorAll(".bar");
            bars.forEach((bar, i) => {
                setTimeout(() => { bar.classList.add("show"); }, i * 50);
            });
        });
    }
    else if (action === 'SELECT_PLAYER' && payload === 1) {
        resetAll();
        swoosh.currentTime = 0;
        swoosh.play();
        curPlayer = 0;
        const lastIndex = getFinalMaxTurn() - 1;
        updateDB({ final_current_player: curPlayer + 1 });
        if(init === "S") {
            if(hasOnlyNonPlayableBars()) {
                document.querySelectorAll(".column").forEach(col => {
                    const bars = col.querySelectorAll(".bar");
                    for (let i = 1; i < bars.length; i++) {
                        if (bars[i].barObj) {
                            changeColorBar(bars[i].barObj, "blue");
                        }
                        const text = bars[i].querySelector(".value");
                        if (text) { text.innerText = roundSD + 1; text.style.opacity = "1"; }
                    }
                });
                roundSD++;
                updateDB({ round_sd: roundSD });
            }
            if (leftNums[lastIndex] !== 1 && rightNums[lastIndex] !== 1) {
                leftNums.shift();
                leftNums.push(1);
                rightNums.shift();
                rightNums.push(1);
                updateDB({
                    final_q_states_p1: leftNums,
                    final_q_states_p2: rightNums,
                });
            }
            updateDB({ final_current_turn: roundSD });
        }
        const activeIdx = getActiveIndex("left");
        activeTurnIndex = activeIdx;
        let bar;
        
        if (init === "H") {
            // Ở vòng H, có nhiều thanh bar, lấy theo index của mảng
            bar = leftCol.querySelectorAll(".bar")[activeIdx + 1];
            updateDB({ final_current_turn: activeIdx + 1 });
        } else {
            // Ở vòng S, chỉ có 1 thanh câu hỏi duy nhất luôn nằm ở index 1
            bar = leftCol.querySelectorAll(".bar")[1];
        }
        
        if (bar) setYellow(bar);
        rightCol.classList.add("dim");
    }

    else if (action === 'SELECT_PLAYER' && payload === 2) {
        resetAll();
        swoosh.currentTime = 0;
        swoosh.play();
        curPlayer = 1;
        updateDB({ final_current_player: curPlayer + 1 });
        if(init === "S") {
            if(hasOnlyNonPlayableBars()) {
                document.querySelectorAll(".column").forEach(col => {
                    const bars = col.querySelectorAll(".bar");
                    for (let i = 1; i < bars.length; i++) {
                        if (bars[i].barObj) {
                            changeColorBar(bars[i].barObj, "blue");
                        }
                        const text = bars[i].querySelector(".value");
                        if (text) {
                            text.innerText = roundSD + 1;
                            text.style.opacity = "1";
                        }
                    }
                });
                roundSD++; 
                updateDB({ round_sd: roundSD });
            }
            const lastIndex = getFinalMaxTurn() - 1;
            if (leftNums[lastIndex] !== 1 && rightNums[lastIndex] !== 1) {
                leftNums.shift();
                leftNums.push(1);
                rightNums.shift();
                rightNums.push(1);
                updateDB({
                    final_q_states_p1: leftNums,
                    final_q_states_p2: rightNums
                });
            }
            updateDB({ final_current_turn: roundSD });
        }
        const activeIdx = getActiveIndex("right");
        activeTurnIndex = activeIdx;
        let bar;
        
        if (init === "H") {
            // Ở vòng H, có nhiều thanh bar, lấy theo index của mảng
            bar = rightCol.querySelectorAll(".bar")[activeIdx + 1];
            updateDB({ final_current_turn: activeIdx + 1 });
        } else {
            // Ở vòng S, chỉ có 1 thanh câu hỏi duy nhất luôn nằm ở index 1
            bar = rightCol.querySelectorAll(".bar")[1];
        }
        
        if (bar) setYellow(bar);
        leftCol.classList.add("dim");
    }
    else if (action === 'CORRECT') {
        correct.currentTime = 0; correct.play();
        changeActive("green");
        quesBarImg.src = "Graphics/QuesBarGreen.png";
        
        const side = (curPlayer === 0) ? "left" : "right";
        const index = activeTurnIndex;
        
        // Tính toán logic thuần túy
        if (side === "left") {
            if (leftNums[index] === 1 || leftNums[index] === 0) leftCorrect++;
            leftNums[index] = 2;
        } else {
            if (rightNums[index] === 1 || rightNums[index] === 0) rightCorrect++;
            rightNums[index] = 2;
        }
        
        // Đẩy lên Database
        updateDB({ 
            final_score_p1: leftCorrect,
            final_score_p2: rightCorrect,
            final_q_states_p1: leftNums,
            final_q_states_p2: rightNums
        });
        closeMediaWipe();
    }
    else if (action === 'WRONG') {
        wrong.currentTime = 0; wrong.play();
        changeActive("red");
        quesBarImg.src = "Graphics/QuesBarRed.png";
        
        const side = (curPlayer === 0) ? "left" : "right";
        const index = activeTurnIndex;
        
        // Tính toán logic thuần túy
        if (side === "left") {
            if (leftNums[index] === 2) leftCorrect--;
            leftNums[index] = 0;
        } else {
            if (rightNums[index] === 2) rightCorrect--;
            rightNums[index] = 0;
        }
        
        // Đẩy lên Database
        updateDB({ 
            final_score_p1: leftCorrect,
            final_score_p2: rightCorrect,
            final_q_states_p1: leftNums,
            final_q_states_p2: rightNums
        });
        closeMediaWipe();
    }
    else if (action === 'SHOW_Q') {
        const quesBar = document.getElementById("quesBar");
        quesBar.classList.remove("fadeOut", "hidden-opacity", "show");
        quesBarImg.src = "Graphics/QuesBar.png";
        showQuestion();
    }
    else if (action === 'NEXT_Q') {
        quesBarImg.src = "Graphics/QuesBar.png";
        nextQuestion();
        closeMediaWipe();
        twlChannel.send({
            type: 'broadcast',
            event: 'control_event',
            payload: { action: 'SYNC_Q', payload: currentQ }
        });
    }
    else if (action === 'FINAL_RESET_COL') {
        const lastIndex = getFinalMaxTurn() - 1;

        if(init === "H") updateDB({ final_current_turn: 1});
        else updateDB({ final_current_turn: roundSD});
        if (!leftCol.classList.contains("dim")) {
            resetColumn(leftCol);
            leftNums = Array(getFinalMaxTurn()).fill(1);
            leftCorrect = 0;
            updateDB({
                final_q_states_p1: leftNums,
                final_score_p1: leftCorrect
            });
        }
        if (!rightCol.classList.contains("dim")) {
            resetColumn(rightCol);
            rightNums = Array(getFinalMaxTurn()).fill(1);
            rightCorrect = 0;
            updateDB({
                final_q_states_p2: rightNums,
                final_score_p2: rightCorrect
            });
        }
    }
    else if (action === 'FINAL_FADE_UI') { document.getElementById("ui").classList.toggle("fade-out"); }
    else if (action === 'FINAL_TOGGLE_MODE') { 
        init = (init === "H") ? "S" : "H";
        hideQuestion();
        resetAll();
        document.querySelectorAll(".bar").forEach(bar => {
            bar.classList.remove("show", "pop", "active");
            bar.style.transition = "none";
            bar.style.transform = "scale(0)";
            void bar.offsetWidth;
            bar.style.transition = ""; 
        });
        console.log("Đã ẩn toàn bộ đồ họa và reset trạng thái!");
    }
    else if (action === 'FINAL_HIDE_Q') { hideQuestion(); }
    else if (action === 'FINAL_HIDE_GRAPHIC') {
        // 1. Ẩn thanh câu hỏi và timebar
        hideQuestion();
        
        // 2. Reset lại tất cả các cột về trạng thái ban đầu (giống resetAll)
        resetAll();
        
        // 3. Xóa các class hiệu ứng trên các bar để "xóa animation"
        document.querySelectorAll(".bar").forEach(bar => {
            bar.classList.remove("show", "pop", "active");
            bar.style.transition = "none";
            bar.style.transform = "scale(0)";
            // Cưỡng ép trình duyệt nhận diện thay đổi
            void bar.offsetWidth;
            bar.style.transition = ""; 
        });
        
        // 4. Nếu có nhạc đang chạy (ví dụ nhạc H2HBed), bạn có thể thêm lệnh pause ở đây
        quesAudio.pause();
        quesAudio.currentTime = 0;
        console.log("Đã ẩn toàn bộ đồ họa và reset trạng thái!");
    }
    else if (action === 'FINAL_RESET_ALL') {
        resetAll();
        resetColumn(leftCol); resetColumn(rightCol);
        leftNums = Array(getFinalMaxTurn()).fill(1);
        rightNums = Array(getFinalMaxTurn()).fill(1);
        leftCorrect = 0;
        rightCorrect = 0;
        updateDB({
            final_q_states_p1: leftNums,
            final_q_states_p2: rightNums,
            final_score_p1: leftCorrect,
            final_score_p2: rightCorrect,
            final_current_turn: 1
        });
    }
    else if (action === 'FINAL_OPEN_PANEL') { openPanel(); }
    else if (action === 'FINAL_WIN') {
        winAudio.currentTime = 0; winAudio.play();
        setTimeout(() => { quesAudio.pause(); ques2Audio.pause(); }, 500);
    }
    else if (action === 'SCREEN_GAME') {
        config.screen = "game";
        updateDB({ 
            game_phase: config.screen 
        });
        document.body.classList.add("fade-out");
        setTimeout(() => { window.location.href = "NormalRound.html"; }, 500);
    } else if (action === 'FINAL_RELOAD_CONFIG') {
        // Ép đọc lại dữ liệu mới nhất từ bộ nhớ hệ thống
        const config = dbCache.weakestlink_config;
        
        if (!config) return;
        // Cập nhật trực tiếp tên vào các thẻ HTML (Dùng querySelector để chắc chắn tìm thấy)
        const p1Name = document.querySelector("#player1Name") || document.getElementById("p1Name");
        const p2Name = document.querySelector("#player2Name") || document.getElementById("p2Name");

        if (p1Name && config.finalPlayer1) p1Name.innerText = config.finalPlayer1;
        if (p2Name && config.finalPlayer2) p2Name.innerText = config.finalPlayer2;

        // Ghi log để kiểm tra xem đã chạy đến đây chưa
        console.log("Đã nhận lệnh reload! Tên mới là:", config.finalPlayer1, config.finalPlayer2);

    }
    else if (action === 'PLAY_SOUND') {
        playRemoteAudio(payload.fileName, payload.volume, payload.type);
    }
    else if (action === 'STOP_SOUND') {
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
// Nhận lệnh phím cứng trực tiếp trên màn hình Final (nếu cần)
document.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k === 's') handleFinalAction('START');
    if (k === '1') handleFinalAction('SELECT_PLAYER', 1);
    if (k === '2') handleFinalAction('SELECT_PLAYER', 2);
    if (k === 'r') handleFinalAction('CORRECT');
    if (k === 'w') handleFinalAction('WRONG');
    if (k === 'q') handleFinalAction('SHOW_Q');
    if (k === 'n') handleFinalAction('NEXT_Q');
    if (k === 'o') handleFinalAction('FINAL_RESET_COL');
    if (k === 'f') handleFinalAction('FINAL_FADE_UI');
    if (k === 'p') handleFinalAction('FINAL_TOGGLE_MODE');
    if (k === 'h') handleFinalAction('FINAL_HIDE_Q');
    if (k === 't') handleFinalAction('FINAL_RESET_ALL');
    if (k === 'e') handleFinalAction('FINAL_WIN');
    if (e.key === 'ArrowLeft') handleFinalAction('SCREEN_GAME');
});

// Lắng nghe tín hiệu không dây từ Controller.html
const twlChannel = supabaseClient.channel('twl_control');
twlChannel.on('broadcast', { event: 'control_event' }, (event) => {
    const { action, payload } = event.payload;
    handleFinalAction(action, payload);
})
.subscribe((status) => {
    if (status === 'SUBSCRIBED') {
        console.log('Final Graphics đã kết nối thành công với Supabase Realtime!');
    }
});
window.addEventListener("storage", (e) => {
    if (e.key === "weakestlink_config") {
        const config = JSON.parse(e.newValue || "{}");
        
        // 1. CẬP NHẬT BIẾN TOÀN CỤC (Để hàm START không bị lấy tên cũ)
        if (config.finalPlayer1) playerNameLeft = config.finalPlayer1;
        if (config.finalPlayer2) playerNameRight = config.finalPlayer2;
        
        // 2. Cập nhật giao diện trực tiếp
        const columns = document.querySelectorAll(".column");
        if (columns[0]) columns[0].querySelector(".name").innerText = playerNameLeft;
        if (columns[1]) columns[1].querySelector(".name").innerText = playerNameRight;
        
        if (typeof updateBlackTextFit === "function") updateBlackTextFit();
    }
});