// --- ROLES CONFIG ---
const rolesDef = {
    "mafia": { 
        name: "მაფია", 
        team: "bad", 
        desc: "შენი მიზანია გაანადგურო ყველა მოქალაქე.", 
        icon: "fa-user-secret", 
        style: "card-mafia" 
    },
    "doctor": { 
        name: "ექიმი", 
        team: "good", 
        desc: "ღამით ირჩევ ვის გადაარჩენ.", 
        icon: "fa-user-md", 
        style: "card-doctor" 
    },
    "detective": { 
        name: "დეტექტივი", 
        team: "good", 
        desc: "ღამით ამოწმებ ერთ ეჭვმიტანილს.", 
        icon: "fa-search", 
        style: "card-detective" 
    },
    "villager": { 
        name: "მოქალაქე", 
        team: "good", 
        desc: "დღისით უნდა იპოვო და გააგდო მაფია.", 
        icon: "fa-user", 
        style: "card-villager" 
    }
};

// --- STATE ---
let players = [];
let nightCount = 1;
let currentIndex = 0;
let nightActions = { mafiaTarget: null, doctorTarget: null };
let timerInterval;

// --- INIT ---
window.onload = function() {
    try {
        createParticles();
        loadPlayers();
        setTimeout(() => {
            const loadScr = document.getElementById('loadingScreen');
            const readyScr = document.getElementById('readyScreen');
            if(loadScr) loadScr.style.display = 'none';
            if(readyScr) readyScr.style.display = 'flex';
        }, 1000);
    } catch (e) {
        console.error("Init Error:", e);
    }
};

// --- NAVIGATION ---
function showMainPage() {
    document.getElementById('readyScreen').style.display = 'none';
    document.getElementById('mainContent').style.display = 'flex';
    setActiveSection('setupSection'); // გარანტირებული გამოჩენა
}

function setActiveSection(id) {
    // ყველა სექციის დამალვა
    document.querySelectorAll('.section').forEach(s => {
        s.classList.remove('active');
        s.style.display = 'none'; // Force hide
    });

    // სასურველი სექციის გამოჩენა
    const target = document.getElementById(id);
    if (target) {
        target.style.display = 'flex'; // Force show
        setTimeout(() => target.classList.add('active'), 10);
    }

    // ლოგოს მართვა
    const logo = document.getElementById('logoArea');
    if (logo) {
        if(id !== 'setupSection') logo.style.display = 'none';
        else logo.style.display = 'block';
    }
}

// --- PLAYER SETUP ---
function addPlayer() {
    const input = document.getElementById('playerName');
    const name = input.value.trim();
    if(name && !players.some(p => p.name === name)) {
        players.push({ 
            name, 
            role: 'villager', 
            isDead: false, 
            id: 'p_' + Date.now() + Math.random() 
        });
        input.value = '';
        updatePlayerList();
        savePlayers();
    }
}

function updatePlayerList() {
    const list = document.getElementById('playerList');
    if(!list) return;
    list.innerHTML = '';
    players.forEach((p, i) => {
        list.innerHTML += `
            <div class="player-item">
                <span>${p.name}</span>
                <button onclick="removePlayer(${i})" class="remove-btn"><i class="fas fa-times"></i></button>
            </div>
        `;
    });
}

function removePlayer(i) { players.splice(i, 1); updatePlayerList(); savePlayers(); }
function savePlayers() { localStorage.setItem('mafiaWikiPlayers', JSON.stringify(players)); }
function loadPlayers() {
    const data = localStorage.getItem('mafiaWikiPlayers');
    if(data) { players = JSON.parse(data); updatePlayerList(); }
}

// --- GAME START ---
function startGame() {
    if(players.length < 4) { alert("მინიმუმ 4 მოთამაშე!"); return; }

    try {
        // Roles Logic
        let deck = [];
        const mafiaSelect = document.getElementById('mafiaCount');
        const mafiaCount = mafiaSelect ? parseInt(mafiaSelect.value) : 1;
        
        for(let i=0; i<mafiaCount; i++) deck.push("mafia");
        
        const docCheck = document.getElementById('roleDoc');
        if(docCheck && docCheck.checked) deck.push("doctor");
        
        const copCheck = document.getElementById('roleCop');
        if(copCheck && copCheck.checked) deck.push("detective");
        
        while(deck.length < players.length) deck.push("villager");
        
        // Shuffle
        deck.sort(() => Math.random() - 0.5);
        
        players.forEach((p, i) => {
            p.role = deck[i];
            p.isDead = false;
        });
        
        nightCount = 1;
        currentIndex = 0;
        
        setActiveSection('roleSection');
        updateRoleReveal();
    } catch (e) {
        alert("შეცდომა თამაშის დაწყებისას: " + e.message);
        console.error(e);
    }
}

// 1. ROLE REVEAL
function updateRoleReveal() {
    const p = players[currentIndex];
    document.getElementById('rolePlayerName').textContent = p.name;
    
    const card = document.getElementById('roleCard');
    card.classList.remove('flipped');
    
    // Reset front content
    const front = document.getElementById('roleCardFront');
    front.innerHTML = `<i class="fas fa-question-circle role-icon"></i><p>შეეხე სანახავად</p>`;
    
    document.getElementById('nextRoleBtn').style.display = 'none';
}

function revealRole() {
    const card = document.getElementById('roleCard');
    // Prevent double click
    if(card.classList.contains('flipped')) return;
    
    card.classList.add('flipped');
    
    const p = players[currentIndex];
    const r = rolesDef[p.role];
    const back = document.getElementById('roleCardBack');
    
    // Show partners
    let extra = "";
    if(p.role === 'mafia') {
        const partners = players.filter(pl => pl.role === 'mafia' && pl !== p).map(pl => pl.name);
        if(partners.length > 0) extra = `<br><span style="color:var(--neon-red)">პარტნიორები: ${partners.join(", ")}</span>`;
    }

    back.className = `role-card-back ${r.style}`;
    back.innerHTML = `
        <i class="fas ${r.icon} role-icon"></i>
        <div class="r-title">${r.name}</div>
        <div class="r-desc">${r.desc}${extra}</div>
    `;
    
    document.getElementById('nextRoleBtn').style.display = 'block';
}

function nextRole() {
    currentIndex++;
    if(currentIndex >= players.length) {
        startNight();
    } else {
        updateRoleReveal();
    }
}

// 2. NIGHT PHASE
function startNight() {
    setActiveSection('nightSection');
    const nc = document.getElementById('nightCount');
    if(nc) nc.textContent = nightCount;
    
    nightActions = { mafiaTarget: null, doctorTarget: null };
    currentIndex = 0;
    updateNightTurn();
}

function updateNightTurn() {
    while(currentIndex < players.length && players[currentIndex].isDead) {
        currentIndex++;
    }

    if(currentIndex >= players.length) {
        resolveNight();
        return;
    }

    const p = players[currentIndex];
    document.getElementById('nightPlayerName').textContent = p.name;
    document.getElementById('nightPassView').style.display = 'block';
    document.getElementById('nightActionView').style.display = 'none';
}

function startNightTurn() {
    document.getElementById('nightPassView').style.display = 'none';
    document.getElementById('nightActionView').style.display = 'block';
    
    const p = players[currentIndex];
    const r = rolesDef[p.role];
    const title = document.getElementById('nightRoleTitle');
    const instr = document.getElementById('nightInstruction');
    const grid = document.getElementById('targetsGrid');
    const okBtn = document.getElementById('nightOkBtn');
    
    title.textContent = r.name;
    title.style.color = (p.role === 'mafia') ? 'var(--neon-red)' : 'var(--neon-blue)';
    grid.innerHTML = '';
    okBtn.style.display = 'none';

    if(p.role === 'villager') {
        instr.textContent = "შენ გძინავს. დააჭირე დასრულებას.";
        okBtn.style.display = 'block';
    } else {
        if(p.role === 'mafia') instr.textContent = "აირჩიე მსხვერპლი:";
        else if(p.role === 'doctor') instr.textContent = "აირჩიე ვის გადაარჩენ:";
        else if(p.role === 'detective') instr.textContent = "აირჩიე ვის შეამოწმებ:";
        
        players.forEach(target => {
            if(!target.isDead) {
                const btn = document.createElement('button');
                btn.className = 'target-btn';
                btn.textContent = target.name;
                btn.onclick = () => submitNightAction(target.id);
                grid.appendChild(btn);
            }
        });
    }
}

function submitNightAction(targetId) {
    const p = players[currentIndex];
    
    if(targetId) {
        if(p.role === 'mafia') nightActions.mafiaTarget = targetId;
        if(p.role === 'doctor') nightActions.doctorTarget = targetId;
        if(p.role === 'detective') {
            const t = players.find(x => x.id == targetId);
            const isBad = t.role === 'mafia';
            alert(`${t.name} არის: ${isBad ? 'მაფია 😈' : 'მშვიდობიანი 😇'}`);
        }
    }
    
    currentIndex++;
    updateNightTurn();
}

// 3. MORNING
function resolveNight() {
    setActiveSection('morningSection');
    let msg = "";
    let deadName = null;
    
    const targetId = nightActions.mafiaTarget;
    const savedId = nightActions.doctorTarget;
    
    if(targetId) {
        if(targetId === savedId) {
            msg = "ღამით თავდასხმა მოხდა, მაგრამ ექიმმა იმუშავა!";
        } else {
            const victim = players.find(x => x.id == targetId);
            victim.isDead = true;
            deadName = victim.name;
            msg = `სამწუხაროდ, ამ ღამით მოკლეს:<br><span class="dead-text">${deadName}</span>`;
        }
    } else {
        msg = "ღამე მშვიდობიანი იყო.";
    }
    
    document.getElementById('morningMessage').innerHTML = msg;
    checkWin();
}

// 4. VOTING
function startVoting() {
    if(checkWin()) return;
    setActiveSection('votingSection');
    startTimer();
    
    const grid = document.getElementById('votingGrid');
    grid.innerHTML = '';
    
    players.forEach(p => {
        if(!p.isDead) {
            const btn = document.createElement('button');
            btn.className = 'target-btn';
            btn.textContent = p.name;
            btn.onclick = () => executeLynch(p.id);
            grid.appendChild(btn);
        }
    });
}

function startTimer() {
    let s = 180;
    const el = document.getElementById('timer');
    if(timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        s--;
        const m = Math.floor(s/60);
        const sec = s%60;
        if(el) el.textContent = `0${m}:${sec<10?'0'+sec:sec}`;
        if(s<=0) clearInterval(timerInterval);
    }, 1000);
}

function executeLynch(id) {
    const p = players.find(x => x.id == id);
    if(confirm(`დარწმუნებული ხართ? ${p.name} გავარდება.`)) {
        p.isDead = true;
        alert(`${p.name} გააგდეს! ის იყო: ${rolesDef[p.role].name}`);
        
        if(!checkWin()) {
            nightCount++;
            startNight();
        }
    }
}

function skipVote() {
    alert("ქალაქმა თავი შეიკავა.");
    nightCount++;
    startNight();
}

// 5. WIN CHECK
function checkWin() {
    const alive = players.filter(p => !p.isDead);
    const mafias = alive.filter(p => p.role === 'mafia');
    
    if(mafias.length === 0) {
        endGame("მოქალაქეებმა გაიმარჯვეს!", "var(--neon-green)");
        return true;
    } 
    if(mafias.length >= alive.length - mafias.length) {
        endGame("მაფიამ გაიმარჯვა!", "var(--neon-red)");
        return true;
    }
    return false;
}

function endGame(text, color) {
    setActiveSection('gameOverSection');
    const t = document.getElementById('winnerTitle');
    if(t) {
        t.textContent = text;
        t.style.color = color;
    }
    
    const list = document.getElementById('rolesList');
    if(list) {
        list.innerHTML = '';
        players.forEach(p => {
            let c = p.role === 'mafia' ? 'var(--neon-red)' : 'var(--neon-blue)';
            list.innerHTML += `<div class="reveal-row"><span style="color:white">${p.name}</span> <span style="color:${c}">${rolesDef[p.role].name}</span></div>`;
        });
    }
    return true;
}

function restartGame() {
    setActiveSection('setupSection');
}

function createParticles() {
    const c = document.getElementById("particles");
    if(!c) return;
    for(let i=0; i<20; i++) {
        let p = document.createElement("div");
        p.className = "particle";
        p.style.left = Math.random()*100 + "%";
        p.style.animationDuration = (5 + Math.random()*10) + "s";
        c.appendChild(p);
    }
}