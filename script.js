(() => {
  "use strict";

  /* ==========================================
     CONFIGURATION
  ========================================== */

  const CONFIG = {
    unlockDate: new Date("2025-12-25T00:00:00+07:00").getTime(),
    canvasWidth: 960,
    canvasHeight: 540,
    gravity: 0.27,
    flapPower: -6.4,
    pipeSpeed: 2.35,
    pipeGap: 220,
    pipeWidth: 72,
    milestones: [20, 50, 70, 100],
    recipient: "Someone Special",
    videoSource: "assets/christmas-video.mp4",

    game: {
      width: 960,
      height: 540,
      ground: 65,
      gravity: 0.27,
      flap: -6.4,
      gap: 220,
      pipeWidth: 72,
      pipeInterval: 300,
      speed: 2.35
    },

    assets: {
      chiikawa: "assets/chiikawa.png",
      usagi: "assets/usagi.png",
      background: "assets/winter-background.png",
      music: "assets/music.mp3",
      gameMusic: "assets/game.mp3",
      bossMusic: "assets/boss.mp3",
      una: "assets/una.mp3",
      unaya: "assets/unaya.mp3",
      skill1: "assets/skill1.mp3",
      skill2: "assets/skill2.mp3",
      skill3: "assets/skill3.mp3",
      video: "assets/christmas-video.mp4",
      boss: "assets/boss.png"
    }
  };

  const $ = id => document.getElementById(id);

  const el = {
    gift: $("gift"),
    hint: $("click-hint"),
    letter: $("letter"),
    modal: $("usagi-modal"),
    closeModal: $("close-modal"),
    snow: $("snow-container"),
    stars: $("stars-container"),
    music: $("bg-music"),
    musicButton: $("music-toggle"),
    startGames: $("start-games"),
    gamesArea: $("games-area"),
    canvas: $("flappy-canvas"),
    overlay: $("flappy-overlay"),
    startGame: $("flappy-start"),
    pause: $("flappy-pause"),
    sound: $("flappy-sound"),
    eventLayer: $("event-layer"),
    score: $("fc-score"),
    best: $("fc-best"),
    gifts: $("fc-gifts"),
    message: $("flappy-message")
  };

  const missing = Object.entries(el)
    .filter(([, value]) => !value)
    .map(([key]) => key);

  if (missing.length) {
    console.error("Christmas Surprise: thiếu phần tử HTML:", missing);
  }

  /* ==========================================
     AUDIO
  ========================================== */

  let audioContext = null;
  let soundEnabled = true;

  function audio() {
    if (!audioContext) {
      const AudioClass = window.AudioContext || window.webkitAudioContext;
      if (AudioClass) audioContext = new AudioClass();
    }

    if (audioContext?.state === "suspended") {
      audioContext.resume().catch(() => {});
    }

    return audioContext;
  }

  function beep(freq, duration = .13, volume = .045, type = "sine", delay = 0) {
    if (!soundEnabled) return;

    const ac = audio();
    if (!ac) return;

    const oscillator = ac.createOscillator();
    const gain = ac.createGain();
    const start = ac.currentTime + delay;

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freq, start);
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(40, freq * .72),
      start + duration
    );

    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + .015);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);

    oscillator.connect(gain);
    gain.connect(ac.destination);

    oscillator.start(start);
    oscillator.stop(start + duration + .02);
  }

  const sfx = {
    sparkle() {
      [880, 1175, 1480].forEach((f, i) =>
        beep(f, .2, .035, "sine", i * .07)
      );
    },

    flap() {
      beep(340, .1, .045, "triangle");
    },

    score() {
      beep(720, .12, .05);
      beep(960, .16, .04, "sine", .08);
    },

    gift() {
      [523, 659, 784, 1047].forEach((f, i) =>
        beep(f, .3, .05, "sine", i * .11)
      );
    },

    paper() {
      beep(420, .15, .04, "triangle");
      beep(570, .12, .025, "triangle", .12);
    },

    hit() {
      beep(170, .28, .06, "sawtooth");
    },

    boss() {
      [110, 146, 196].forEach((f, i) =>
        beep(f, .55, .04, "sawtooth", i * .16)
      );
    },

    shoot() {
      beep(680, .08, .035, "triangle");
    },

    win() {
      [523, 659, 784, 1047, 1318].forEach((f, i) =>
        beep(f, .4, .05, "sine", i * .13)
      );
    }
  };

  const unaAudio = new Audio(CONFIG.assets.una);
  unaAudio.preload = "auto";

  function playUnaClick() {
    if (!soundEnabled) return;
    audio();

    const clip = unaAudio.cloneNode();
    clip.volume = 0.09;
    clip.play().catch(() => {});
  }

  const unayaAudio = new Audio(CONFIG.assets.unaya);
  unayaAudio.preload = "auto";

  function playUnayaBoss() {
    if (!soundEnabled) return;
    audio();

    const clip = unayaAudio.cloneNode();
    clip.volume = 0.55;
    clip.play().catch(() => {});
  }

  const bossSkillAudio = {
    skill1: new Audio(CONFIG.assets.skill1),
    skill2: new Audio(CONFIG.assets.skill2),
    skill3: new Audio(CONFIG.assets.skill3)
  };

  Object.values(bossSkillAudio).forEach(track => {
    track.preload = "auto";
  });

  function playBossSkillSound(skillKey) {
    if (!soundEnabled) return;
    audio();

    const base = bossSkillAudio[skillKey];
    if (!base) return;

    const clip = base.cloneNode();
    clip.volume = 0.45;
    clip.play().catch(() => {});
  }

  /* ==========================================
     MAGIC PARTICLES
  ========================================== */

  function burst(x, y, amount = 22) {
    const symbols = ["✦", "✧", "✨", "❄", "✴"];

    for (let i = 0; i < amount; i++) {
      const p = document.createElement("span");
      p.className = "magic-particle";
      p.textContent = symbols[Math.floor(Math.random() * symbols.length)];

      p.style.left = `${x + Math.random() * 100 - 50}px`;
      p.style.top = `${y + Math.random() * 70 - 35}px`;
      p.style.setProperty("--move-x", `${Math.random() * 220 - 110}px`);
const dur = `${1.5 + Math.random()}s`;
p.style.setProperty("--dur", dur);
p.style.animationDuration = dur;

      document.body.appendChild(p);
      setTimeout(() => p.remove(), 2800);
    }
  }

  function burstOn(node, amount = 25) {
    if (!node) return;

    const r = node.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, amount);
  }

  /* ==========================================
     SNOW AND STARS
  ========================================== */

  function makeSnow() {
    if (!el.snow || document.hidden) return;

    const node = document.createElement("div");
    const symbols = ["❄", "❅", "❆", "•"];
    const duration = 8 + Math.random() * 9;

    node.className = "snowflake";
    node.textContent = symbols[Math.floor(Math.random() * symbols.length)];
    node.style.left = `${Math.random() * 100}vw`;
    node.style.fontSize = `${6 + Math.random() * 13}px`;
    node.style.opacity = `${.2 + Math.random() * .65}`;
    node.style.animationDuration = `${duration}s`;

    el.snow.appendChild(node);
    setTimeout(() => node.remove(), duration * 1000);
  }

  function makeStar() {
    if (!el.stars || document.hidden) return;

    const node = document.createElement("span");
    node.textContent = Math.random() > .5 ? "✦" : "✧";

    Object.assign(node.style, {
      position: "fixed",
      left: `${Math.random() * 100}vw`,
      top: `${Math.random() * 100}vh`,
      color: "#f5d58b",
      fontSize: `${5 + Math.random() * 10}px`,
      opacity: "0",
      pointerEvents: "none",
      transition: "opacity 1.4s ease",
      textShadow: "0 0 12px #f5d58b"
    });

    el.stars.appendChild(node);
    requestAnimationFrame(() => node.style.opacity = ".75");

    setTimeout(() => {
      node.style.opacity = "0";
      setTimeout(() => node.remove(), 1500);
    }, 2000 + Math.random() * 1500);
  }

  setInterval(makeSnow, 180);
  setInterval(makeStar, 380);

  /* ==========================================
     MUSIC
  ========================================== */

  const musicTracks = {
    bg: el.music,
    game: new Audio(CONFIG.assets.gameMusic),
    boss: new Audio(CONFIG.assets.bossMusic)
  };

  Object.values(musicTracks).forEach(track => {
    if (!track) return;
    track.loop = true;
    track.volume = 0.3;
  });

  let currentMusic = "bg";
  let userMutedMusic = false;

  function updateMusicButton(isPlaying) {
    if (!el.musicButton) return;
    el.musicButton.textContent = isPlaying ? "🎵" : "🔇";
    el.musicButton.classList.toggle("playing", isPlaying);
  }

  async function playMusic(name) {
    currentMusic = name;

    Object.entries(musicTracks).forEach(([key, track]) => {
      if (key !== name && track) track.pause();
    });

    const target = musicTracks[name];
    if (!target || userMutedMusic) {
      updateMusicButton(false);
      return;
    }

    target.volume = 0.7;
    try {
      await target.play();
      updateMusicButton(true);
    } catch (error) {
      console.warn("Không thể phát nhạc:", error);
    }
  }

  function startMusicAfterInteraction() {
    playMusic(currentMusic);
  }

  el.musicButton?.addEventListener("click", () => {
    audio();
    userMutedMusic = !userMutedMusic;
    if (userMutedMusic) {
      Object.values(musicTracks).forEach(track => track?.pause());
      updateMusicButton(false);
    } else {
      playMusic(currentMusic);
    }
  });

  document.addEventListener("pointerdown", startMusicAfterInteraction, { once: true });
  document.addEventListener("keydown", startMusicAfterInteraction, { once: true });

  /* ==========================================
     GIFT OPENING
  ========================================== */

  let giftOpened = false;

  el.gift?.addEventListener("click", () => {
    if (giftOpened) return;

    if (Date.now() < CONFIG.unlockDate) {
      el.gift.classList.remove("shake");
      void el.gift.offsetWidth;
      el.gift.classList.add("shake");
      el.modal?.classList.add("show");
      sfx.sparkle();
      return;
    }

    giftOpened = true;
    audio();

    el.gift.classList.add("opening");

    if (el.hint) {
      el.hint.textContent = "🎁 MÓN QUÀ ĐANG ĐƯỢC MỞ...";
    }

    const message = document.createElement("div");
    message.className = "opening-message";
    message.textContent = "Một chút phép màu đang đến... ✨";
    el.hint?.after(message);

    burstOn(el.gift, 28);
    sfx.gift();

    const stages = [
      [2000, "✨ Hộp quà đang rung lên..."],
      [4000, "🎀 Chiếc nơ đang được tháo ra..."],
      [6000, "🌟 Ánh sáng Giáng Sinh đang xuất hiện..."],
      [8000, "🎁 Sắp khám phá được bí mật rồi..."]
    ];

    stages.forEach(([time, text]) => {
      setTimeout(() => {
        if (!message.isConnected) return;

        message.textContent = text;
        burstOn(el.gift, 16);
        sfx.sparkle();
      }, time);
    });

    setTimeout(() => {
      el.gift.classList.remove("opening");
      el.gift.classList.add("gift-complete");
      el.gift.disabled = true;

      message.remove();

      if (el.hint) el.hint.style.display = "none";

      burstOn(el.gift, 40);
      sfx.win();

      el.letter?.classList.add("show");

      el.letter?.scrollIntoView({
        behavior: "smooth",
        block: "center"
      });
    }, 10000);
  });

  el.closeModal?.addEventListener("click", () => {
    el.modal?.classList.remove("show");
  });

  el.modal?.addEventListener("click", event => {
    if (event.target === el.modal) {
      el.modal.classList.remove("show");
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      el.modal?.classList.remove("show");
    }
  });

  el.startGames?.addEventListener("click", () => {
    playUnaClick();
    el.gamesArea?.classList.add("show");

    el.startGames.disabled = true;
    el.startGames.style.opacity = ".65";

    el.gamesArea?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

    sfx.sparkle();
  });

  /* ==========================================
     GAME SETUP
  ========================================== */

  const canvas = el.canvas;
  const ctx = canvas?.getContext("2d");

  if (!canvas || !ctx) {
    console.error("Không tìm thấy canvas trò chơi.");
    return;
  }

  const W = CONFIG.game.width;
  const H = CONFIG.game.height;
  const GROUND = CONFIG.game.ground;

  canvas.width = W;
  canvas.height = H;

  const character = new Image();
  character.src = CONFIG.assets.chiikawa;
  const bossSprite = new Image();
bossSprite.src = CONFIG.assets.boss;

let bossTelegraph = null;
let bossFlash = 0;
let bossCutscene = null;
let screenShake = 0;

  let state = "ready";
  let raf = 0;
  let lastTime = 0;
  let worldTime = 0;

  let score = 0;
let gifts = 0;
let best = 0;
let endlessMode = false;

// Hệ thống sinh mạng
const MAX_HEARTS = 3;
const INVULNERABILITY_TIME = 150; // khoảng 2,5 giây ở 60 FPS

let hearts = MAX_HEARTS;
let invulnerableFrames = 0;
const HOLD_AFTER_HIT_MS = 2000;
let holdUntil = 0;
const BOSS_PLAYER_MAX_HP = 12;
let bossPlayerHp = BOSS_PLAYER_MAX_HP;

// Hiển thị trái tim trên thanh HUD
const heartHud = document.createElement("span");
heartHud.id = "fc-hearts";
heartHud.className = "heart-hud";
heartHud.setAttribute("aria-label", "Số trái tim còn lại");

document.querySelector(".flappy-hud")?.appendChild(heartHud);

  try {
    best = Number(localStorage.getItem("christmasFlappyBest") || 0);
  } catch {
    best = 0;
  }

  const player = {
    x: 220,
    y: 250,
    vy: 0,
    radius: 20,
    rotation: 0
  };

  let pipes = [];
  let boss = null;
  let shots = [];
  let enemyShots = [];
  bossPlayerHp = BOSS_PLAYER_MAX_HP;

  function updateHUD() {
    if (el.score) el.score.textContent = score;
    if (el.best) el.best.textContent = best;
    if (el.gifts) el.gifts.textContent = gifts;

    if (heartHud) {
        heartHud.textContent =
            "❤️".repeat(hearts) + "🖤".repeat(MAX_HEARTS - hearts);
    }
}

  function setMessage(text) {
    if (el.message) el.message.textContent = text;
  }

  function saveBest() {
    if (score > best) {
      best = score;

      try {
        localStorage.setItem("christmasFlappyBest", String(best));
      } catch (error) {
        console.warn("Không thể lưu kỷ lục:", error);
      }
    }

    updateHUD();
  }

   function resetGame(keepCenter = false) {
    cancelAnimationFrame(raf);

    score = 0;
    gifts = 0;
    hearts = MAX_HEARTS;
    bossPlayerHp = BOSS_PLAYER_MAX_HP;
    invulnerableFrames = 0;
    holdUntil = 0;

    if (!keepCenter) {
      player.x = 220;
      player.y = 250;
    }
    player.vy = 0;
    player.rotation = 0;

    pipes = [];
    boss = null;
    shots = [];
    enemyShots = [];
    worldTime = 0;

    state = "playing";
    updateHUD();

    el.overlay?.classList.add("hidden");

    setMessage("Bay qua những cánh cổng tuyết để tìm quà bí mật.");

    if (el.startGame) {
      el.startGame.textContent = "BẮT ĐẦU BAY ✨";
    }

    if (el.pause) {
      el.pause.textContent = "Ⅱ Tạm dừng";
    }

    lastTime = performance.now();
    raf = requestAnimationFrame(loop);
  }

  function flap() {
    if (state !== "playing" && state !== "boss") return;
    player.vy = CONFIG.game.flap;
    player.rotation = -.35;

    sfx.flap();

    if (state === "boss") {
      fireShot();
    }
  }

  /* ==========================================
     PIPE GENERATION
  ========================================== */

  function addPipe() {
    const gap = CONFIG.game.gap;
    const margin = 52;

    const minCenter = gap / 2 + margin;
    const maxCenter = H - GROUND - gap / 2 - margin;

    const center =
      minCenter + Math.random() * Math.max(0, maxCenter - minCenter);

    pipes.push({
      x: W + 20,
      width: CONFIG.game.pipeWidth,
      center,
      gap,
      scored: false
    });
  }

  /* ==========================================
   HEART & INVULNERABILITY SYSTEM
========================================== */

function loseHeart() {
   if (state === "boss") {
      if (invulnerableFrames > 0 || performance.now() < holdUntil) return;

      bossPlayerHp--;
      sfx.hit();
      enemyShots.length = 0;

      invulnerableFrames = INVULNERABILITY_TIME;
      holdUntil = performance.now() + HOLD_AFTER_HIT_MS;

      player.y = (H - GROUND) * 0.5;
      player.vy = 0;
      player.rotation = 0;

      if (bossPlayerHp <= 0) {
        holdUntil = 0;
        gameOver();
        return;
      }

      setMessage(`Bị trúng đòn! Còn ${bossPlayerHp}/${BOSS_PLAYER_MAX_HP} HP — nghỉ 2 giây rồi né tiếp.`);
      burstOn(canvas, 24);
      return;
    } 
  if (state !== "playing" && state !== "boss") return;
    if (invulnerableFrames > 0 || performance.now() < holdUntil) return;

    hearts--;
    sfx.hit();

    pipes.length = 0;
    enemyShots.length = 0;

    invulnerableFrames = INVULNERABILITY_TIME;
    holdUntil = performance.now() + HOLD_AFTER_HIT_MS;

    player.y = (H - GROUND) * 0.5;
    player.vy = 0;
    player.rotation = 0;

    updateHUD();

    if (hearts <= 0) {
        holdUntil = 0;
        gameOver();
        return;
    }

    setMessage(`Mất 1 tim! Còn ${hearts} ❤️ — đứng nghỉ 2 giây rồi bay tiếp nhé.`);
    burstOn(canvas, 24);
}

  function updatePipes(dt) {
    if (invulnerableFrames > 0) {
    pipes.length = 0;
    return;
}
    if (
      !pipes.length ||
      pipes[pipes.length - 1].x < W - CONFIG.game.pipeInterval
    ) {
      addPipe();
    }

    for (let i = pipes.length - 1; i >= 0; i--) {
      const p = pipes[i];
      p.x -= CONFIG.game.speed * dt;

      if (!p.scored && p.x + p.width < player.x) {
        p.scored = true;
        score++;

        sfx.score();
        updateHUD();
        milestoneCheck();

        if (state !== "playing") return;
      }

      if (p.x + p.width < -10) {
        pipes.splice(i, 1);
        continue;
      }

      const overlapsX =
        player.x + player.radius > p.x &&
        player.x - player.radius < p.x + p.width;

      const topEdge = p.center - p.gap / 2;
      const bottomEdge = p.center + p.gap / 2;

      if (
    overlapsX &&
    (
        player.y - player.radius < topEdge ||
        player.y + player.radius > bottomEdge
    )
) {
    loseHeart();
    return;
}
    }
  }

  /* ==========================================
     MILESTONE SEQUENCE
  ========================================== */

  function milestoneCheck() {
    if (score === 20) {
      showLetterReward(
        "Một lời nhắn dành riêng cho bạn",
        "HAHAHAHAHA",
        "Chơi vui k -)) thật ra thì năm nay cuộc đời tớ nó hơi nhạt XD cảm ơn cậu đã cho cuộc đời tớ chút sắc màu nhé :3",
        "J97 ✦"
      );
    } else if (score === 50) {
      showVideoReward();
    } else if (score === 70) {
      showLetterReward(
        "Một lá thư thứ hai",
        "Vip quá nhỉ, đi được tới đây luôn O_O",
        "KKK dù sao thì cũng sắp thi rồi mong trò chơi nhỏ này của tớ có thể giúp cậu giảm tí sì trét -)), đừng cố quá nhé",
        "SonTungMTP ✦"
      );
    } else if (score === 100) {
      beginBoss();
    }
  }

  function pauseForReward() {
    state = "reward";
    cancelAnimationFrame(raf);

    gifts++;
    updateHUD();

    sfx.gift();
  }

  let countdownTimer = null;

function resumeWithCountdown(onDone) {
    clearInterval(countdownTimer);

    if (el.eventLayer) {
        const card = el.eventLayer.querySelector(".milestone-card, .final-christmas");
        if (card) card.style.display = "none";

        const box = document.createElement("div");
        box.className = "reward-countdown-overlay";

        const num = document.createElement("div");
        num.className = "reward-countdown-number";

        const label = document.createElement("div");
        label.className = "reward-countdown-label";
        label.textContent = "Sẵn sàng bay tiếp";

        box.append(num, label);
        el.eventLayer.appendChild(box);

        let n = 3;
        const tick = () => {
            num.textContent = String(n);
            num.style.animation = "none";
            void num.offsetWidth;
            num.style.animation = "countdownPop 0.7s ease-out both";
            beep(520 + (3 - n) * 140, 0.14, 0.04, "sine");
            n--;
            if (n < 0) {
                clearInterval(countdownTimer);
                countdownTimer = null;
                box.remove();
                onDone();
            }
        };

        tick();
        countdownTimer = setInterval(tick, 850);
    } else {
        onDone();
    }
}

function startGameWithCountdown(onDone) {
  clearInterval(countdownTimer);
  cancelAnimationFrame(raf);

  const host = el.eventLayer || document.querySelector(".flappy-frame") || document.body;
  host.querySelectorAll(".reward-countdown-overlay").forEach(n => n.remove());

  const box = document.createElement("div");
  box.className = "reward-countdown-overlay";

  const num = document.createElement("div");
  num.className = "reward-countdown-number";

  const label = document.createElement("div");
  label.className = "reward-countdown-label";
  label.textContent = "Chuẩn bị bay";

  box.append(num, label);
  host.appendChild(box);

  const seq = ["1", "2", "3"];
  let idx = 0;

  player.x = 220;
  player.y = (H - GROUND) * 0.5;
  player.vy = 0;
  player.rotation = 0;

  const step = () => {
    if (idx >= seq.length) {
      clearInterval(countdownTimer);
      box.remove();
      onDone();
      return;
    }

    num.textContent = seq[idx];
    num.style.animation = "none";
    void num.offsetWidth;
    num.style.animation = "countdownPop 0.7s ease-out both";
    beep(520 + idx * 140, 0.14, 0.04, "sine");
    idx++;
  };

  step();
  countdownTimer = setInterval(step, 850);
}

  function resumeAfterReward() {
    if (el.eventLayer) {
      el.eventLayer.innerHTML = "";
    }

    state = "playing";
    lastTime = performance.now();
    raf = requestAnimationFrame(loop);

    sfx.sparkle();
  }

  /* ==========================================
     LETTER REWARD
  ========================================== */

  function showLetterReward(title, message, body, signOff = "With love ♡") {
    pauseForReward();

    if (!el.eventLayer) return;

    el.eventLayer.innerHTML = `
      <div class="milestone-backdrop"></div>

      <section class="milestone-card">
        <div class="small-label">A LITTLE CHRISTMAS GIFT</div>
        <h2>You've got a letter</h2>

        <p>
          Một phong thư đã được gửi đến bạn.
          Hãy nhận lấy và khám phá điều bí mật bên trong nhé.
        </p>

        <div class="letter-reward-scene">
          <div class="reward-envelope" role="button" tabindex="0"
               aria-label="Nhận phong thư">
            <div class="envelope-back"></div>
            <div class="envelope-paper"></div>
            <div class="envelope-pocket"></div>
            <div class="envelope-flap"></div>
            <div class="envelope-seal">✦</div>
          </div>
        </div>

        <div class="envelope-instruction">
          CHẠM VÀO PHONG THƯ ĐỂ NHẬN
        </div>

        <div class="letter-content-reveal">
          <h3>${escapeText(title)}</h3>
          <p>${escapeText(message)}</p>
          <p>${escapeText(body)}</p>
          <p style="text-align:right;font-style:italic">${escapeText(signOff)}</p>
        </div>

        <button class="continue-button" type="button" hidden>
          TIẾP TỤC HÀNH TRÌNH ✦
        </button>
      </section>
    `;

    const envelope = el.eventLayer.querySelector(".reward-envelope");
    const instruction = el.eventLayer.querySelector(".envelope-instruction");
    const content = el.eventLayer.querySelector(".letter-content-reveal");
    const next = el.eventLayer.querySelector(".continue-button");

    let opened = false;

    function openLetter() {
      if (opened) return;

      opened = true;
      envelope.classList.add("opened");
      instruction.textContent = "✦ ĐANG MỞ PHONG THƯ ✦";

      sfx.paper();
      burstOn(envelope, 30);

      setTimeout(() => {
        content.classList.add("show");
        instruction.textContent = "A LITTLE MESSAGE FOR YOU";
        next.hidden = false;

        sfx.sparkle();
        burstOn(content, 25);
      }, 1250);
    }

    envelope.addEventListener("click", openLetter);

    envelope.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openLetter();
      }
    });

    next.addEventListener("click", () => resumeWithCountdown(resumeAfterReward));
  }

  /* ==========================================
     VIDEO REWARD
  ========================================== */

  function showVideoReward() {
    pauseForReward();

    if (!el.eventLayer) return;

    el.eventLayer.innerHTML = `
      <div class="milestone-backdrop"></div>

      <section class="milestone-card">
        <div class="small-label">A SPECIAL CHRISTMAS MEMORY</div>
        <h2>A little movie for you</h2>

        <p>
          Bạn vừa tìm thấy một món quà đặc biệt.
          Hãy dành một chút thời gian để xem nhé.
        </p>

        <div class="video-gift">
          <video autoplay loop muted controls playsinline preload="auto">
            <source src="${CONFIG.videoSource}" type="video/mp4">
            Trình duyệt không hỗ trợ video.
          </video>

          <div class="video-caption">A little moment, just for you.</div>

          <p class="video-unavailable" hidden>
            Video sẽ xuất hiện khi bạn thêm file
            assets/christmas-video.mp4.
          </p>
        </div>

        <button class="continue-button" type="button">
          TIẾP TỤC HÀNH TRÌNH ✦
        </button>
      </section>
    `;

    const video = el.eventLayer.querySelector("video");
    video.play().catch(() => {});
    const next = el.eventLayer.querySelector(".continue-button");
    const videoSource = video.querySelector("source");
    const unavailable = el.eventLayer.querySelector(".video-unavailable");

    video.addEventListener("error", () => {
      if (unavailable) unavailable.hidden = false;
    });

    if (videoSource) {
      videoSource.addEventListener("error", () => {
        if (unavailable) unavailable.hidden = false;
      });
    }

    next.addEventListener("click", () => {
  video.pause();
  resumeWithCountdown(resumeAfterReward);
    });
  }

  function escapeText(text) {
    return String(text).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  /* ==========================================
     BOSS
  ========================================== */

  function beginBoss() {
    playMusic("boss");
    playUnayaBoss();
    state = "boss-intro";
    cancelAnimationFrame(raf);

    pipes = [];
    shots = [];
    enemyShots = [];
    bossTelegraph = null;
    bossFlash = 0;
    bossPlayerHp = BOSS_PLAYER_MAX_HP;

    boss = {
      x: W + 140,
      y: (H - GROUND) * 0.5,
      radius: 68,
      hp: 120,
      maxHp: 120,
      baseX: 760,
      timer: 0,
      attackTimer: 0,
      patternIndex: 0,
      phase: 1,
      dashState: "none",
      dashTimer: 0,
      dashTargetY: 250,
      spiralAngle: 0
    };

    bossCutscene = {
      type: "intro",
      timer: 0,
      duration: 95,
      cardShown: false
    };

    sfx.boss();
    screenShake = 10;

    if (el.eventLayer) el.eventLayer.innerHTML = "";

    lastTime = performance.now();
    raf = requestAnimationFrame(loop);
  }

  function fireShot() {
    if (state !== "boss") return;

    shots.push({
      x: player.x + 25,
      y: player.y,
      vx: 8,
      radius: 8
    });

    sfx.shoot();
  }

  function spawnBossPattern() {
  const enraged = boss.hp <= boss.maxHp * 0.5;
  boss.phase = enraged ? 2 : 1;

  const patterns = ["spread", "dash", "spiral", "snowfall"];
  const pattern = patterns[boss.patternIndex % patterns.length];
  boss.patternIndex++;

  const aimAngle = Math.atan2(player.y - boss.y, player.x - boss.x);

  if (pattern === "spread") {
    playBossSkillSound("skill1");
    const count = enraged ? 4 : 3;
const spreadStep = enraged ? 0.24 : 0.3;
const speed = enraged ? 4.4 : 3.6;
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * spreadStep;
      const angle = aimAngle + offset;
      enemyShots.push({
        x: boss.x - 52,
        y: boss.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 12,
        kind: "orb"
      });
    }
    beep(240, 0.16, 0.035, "triangle");
  } else if (pattern === "dash") {
    playBossSkillSound("skill2");
    boss.dashState = "telegraph";
   boss.dashTimer = enraged ? 48 : 62;
    boss.dashTargetY = Math.max(95, Math.min(H - GROUND - 95, player.y));
    bossTelegraph = {
      fromX: boss.x,
      fromY: boss.y,
      toX: 210,
      toY: boss.dashTargetY,
      ttl: boss.dashTimer
    };
    beep(165, 0.22, 0.04, "sawtooth");
  } else if (pattern === "spiral") {
    playBossSkillSound("skill3");
    const arms = enraged ? 3 : 2;
const speed = enraged ? 3.5 : 2.9;
    for (let i = 0; i < arms; i++) {
      const angle = boss.spiralAngle + (Math.PI * 2 * i) / arms;
      enemyShots.push({
        x: boss.x - 36,
        y: boss.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 9,
        kind: "shard"
      });
    }
    boss.spiralAngle += enraged ? 0.65 : 0.48;
    beep(330, 0.12, 0.03, "sine");
  } else if (pattern === "snowfall") {
    playBossSkillSound("skill3");
    const cols = enraged ? 4 : 2;
    const span = W - 260;
    const vy = enraged ? 3.4 : 2.6;
    for (let i = 0; i < cols; i++) {
      const laneX = 240 + ((i + Math.random() * 0.65) / cols) * span;
      enemyShots.push({
        x: laneX,
        y: -18 - i * 26,
        vx: -0.7,
        vy,
        radius: 11,
        kind: "hail"
      });
    }
    beep(290, 0.15, 0.03, "triangle");
  }
}

function updateBossCutscene(dt) {
    if (!bossCutscene) return;
    bossCutscene.timer += dt;
    if (screenShake > 0) screenShake = Math.max(0, screenShake - 0.45 * dt);

    if (bossCutscene.type === "intro") {
      if (boss) {
        const t = Math.min(1, bossCutscene.timer / 55);
        const ease = 1 - Math.pow(1 - t, 3);
        boss.x = (W + 140) + (boss.baseX - (W + 140)) * ease;
        boss.y = (H - GROUND) * 0.5 + Math.sin(bossCutscene.timer * 0.18) * 8;
      }

      if (bossCutscene.timer >= bossCutscene.duration && !bossCutscene.cardShown) {
        bossCutscene.cardShown = true;
        cancelAnimationFrame(raf);

        if (el.eventLayer) {
          el.eventLayer.innerHTML = `
            <div class="milestone-backdrop"></div>
            <section class="milestone-card">
              <div class="small-label">THE FINAL CHALLENGE</div>
              <h2>The Snow Monster</h2>
              <p>
                Một sinh vật tuyết khổng lồ đang chắn đường.
                Hãy né những quả cầu tuyết và phản công để bảo vệ
                món quà Giáng Sinh cuối cùng!
              </p>
              <p>Nhấn Space hoặc chạm màn hình để bay và bắn.</p>
              <button class="continue-button" id="begin-boss" type="button">
                ĐỐI ĐẦU NGAY ✦
              </button>
            </section>
          `;

          el.eventLayer.querySelector("#begin-boss")?.addEventListener("click", () => {
      cancelAnimationFrame(raf);
      el.eventLayer.innerHTML = "";
      bossCutscene = null;
      state = "boss";
      lastTime = performance.now();
      raf = requestAnimationFrame(loop);
    });
        }
      }
      return;
    }

    if (bossCutscene.type === "death") {
      if (bossCutscene.timer < 24 && Math.floor(bossCutscene.timer) % 6 === 0) {
        screenShake = Math.max(screenShake, 12);
        bossFlash = 6;
      }

      bossCutscene.particles.forEach(p => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 0.08 * dt;
        p.life = Math.max(0, p.life - p.decay * dt);
      });

      // Sau nhịp nổ đầu, bức thư bay từ vị trí boss ra giữa màn hình
      const flyStart = 28;
      const flyDuration = 58;
      const p = Math.max(0, Math.min(1, (bossCutscene.timer - flyStart) / flyDuration));
      const ease = 1 - Math.pow(1 - p, 3);
      const targetX = W * 0.5;
      const targetY = (H - GROUND) * 0.5;

      bossCutscene.letterX = bossCutscene.x + (targetX - bossCutscene.x) * ease;
      bossCutscene.letterY = bossCutscene.y + (targetY - bossCutscene.y) * ease - Math.sin(p * Math.PI) * 55;

      if (bossCutscene.timer >= bossCutscene.duration) {
        cancelAnimationFrame(raf);
        bossCutscene = null;
        boss = null;
        state = "victory";
        sfx.win();
        showFinal();
      }
    }
  }

function updateBoss(dt) {
  if (!boss) return;

  boss.timer += dt;
  if (bossFlash > 0) bossFlash = Math.max(0, bossFlash - dt);

  if (performance.now() < holdUntil) {
    player.vy = 0;
    player.rotation = 0;
    return;
  }

  player.vy += CONFIG.game.gravity * dt;
  player.y += player.vy * dt;
  player.rotation = Math.max(-0.45, Math.min(0.8, player.vy * 0.055));

  if (player.y < player.radius) {
    player.y = player.radius;
    player.vy = 0;
  }
  if (player.y > H - GROUND - player.radius) {
    player.y = H - GROUND - player.radius;
    player.vy = 0;
  }

  if (boss.dashState === "telegraph") {
    boss.dashTimer -= dt;
    if (bossTelegraph) bossTelegraph.ttl = boss.dashTimer;
    if (boss.dashTimer <= 0) {
      boss.dashState = "dashing";
      boss.dashTimer = 24;
      bossTelegraph = null;
    }
  } else if (boss.dashState === "dashing") {
    boss.x += (210 - boss.x) * 0.16 * dt;
    boss.y += (boss.dashTargetY - boss.y) * 0.16 * dt;
    boss.dashTimer -= dt;
    if (boss.dashTimer <= 0) {
      boss.dashState = "returning";
    }
  } else if (boss.dashState === "returning") {
    boss.x += (boss.baseX - boss.x) * 0.12 * dt;
    const hoverY = 250 + Math.sin(boss.timer * 0.035) * 90;
    boss.y += (hoverY - boss.y) * 0.12 * dt;
    if (Math.abs(boss.x - boss.baseX) < 8) {
      boss.x = boss.baseX;
      boss.dashState = "none";
      boss.attackTimer = -20;
    }
  } else {
    boss.x += (boss.baseX - boss.x) * 0.1 * dt;
    boss.y = 250 + Math.sin(boss.timer * 0.035) * 90;

    boss.attackTimer += dt;
    const interval = boss.hp <= boss.maxHp * 0.5 ? 105 : 145;
    if (boss.attackTimer >= interval) {
      boss.attackTimer = 0;
      spawnBossPattern();
    }
  }

  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i];
    s.x += s.vx * dt;

    if (Math.hypot(s.x - boss.x, s.y - boss.y) < boss.radius + s.radius) {
      shots.splice(i, 1);
      boss.hp--;
      bossFlash = 8;
      beep(310, 0.12, 0.04, "triangle");

      if (boss.hp <= 0) {
        winGame();
        return;
      }
    } else if (s.x > W + 20) {
      shots.splice(i, 1);
    }
  }

  if (
    invulnerableFrames <= 0 &&
    Math.hypot(player.x - boss.x, player.y - boss.y) < player.radius + boss.radius - 10
  ) {
    loseHeart();
    return;
  }

  for (let i = enemyShots.length - 1; i >= 0; i--) {
    const s = enemyShots[i];
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    if (
      invulnerableFrames <= 0 &&
      Math.hypot(s.x - player.x, s.y - player.y) < s.radius + player.radius - 3
    ) {
      loseHeart();
      return;
    }

    if (s.x < -40 || s.x > W + 60 || s.y > H + 40) {
      enemyShots.splice(i, 1);
    }
  }
}

function winGame() {
    if (state === "boss-dying" || state === "victory") return;
    playMusic("game");
    state = "boss-dying";
    bossTelegraph = null;
    enemyShots = [];
    shots = [];
    bossFlash = 18;
    screenShake = 18;

    const bx = boss ? boss.x : 760;
    const by = boss ? boss.y : 250;

    bossCutscene = {
      type: "death",
      timer: 0,
      duration: 135,
      x: bx,
      y: by,
      letterX: bx,
      letterY: by,
      particles: Array.from({ length: 42 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 42 + (Math.random() - 0.5) * 0.25;
        const speed = 2.2 + Math.random() * 6.8;
        return {
          x: bx,
          y: by,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 4 + Math.random() * 7,
          life: 1,
          decay: 0.014 + Math.random() * 0.016,
          color: i % 3 === 0 ? "#ffe7a0" : i % 3 === 1 ? "#ff8fa3" : "#eefaff"
        };
      })
    };

    burstOn(canvas, 55);
    beep(140, 0.35, 0.06, "sawtooth");
    beep(520, 0.25, 0.04, "triangle", 0.12);
  }

  function showFinal() {
    if (!el.eventLayer) return;

    el.eventLayer.innerHTML = `
      <div class="milestone-backdrop"></div>

      <section class="final-christmas">
        <div class="final-kicker">✦ THE MAGIC OF CHRISTMAS ✦</div>

        <h2>Merry Christmas</h2>

        <span class="recipient">
          to ${escapeText(CONFIG.recipient)}
        </span>

        <p>
          Bạn đã vượt qua chuyến hành trình mùa đông
          và tìm thấy món quà cuối cùng.
        </p>

        <p>
          Sang năm mới tớ hy vọng rằng cậu sẽ gặp được nhiều may mắn, chúc cậu luôn vui vẻ, hạnh phúc, ay za hết gì để chúc gòi, cậu đẹp sẵn rồi nên chúc xinh đẹp chi cho thừa -)) tóm lại là THI TỐT NHÉ, CỐ GẮNG HẾT MÌNH, VÌ MỘT CÁI TẾT ẤM NO, HẠNH PHÍC
        </p>

        <p style="color:#f5d58b;font-family:'Great Vibes',cursive;font-size:32px">
          Ronaldo ✦
        </p>

        <button class="continue-button" id="finish-adventure" type="button">
          Ở LẠI TRONG KHOẢNH KHẮC NÀY ✦
        </button>
      </section>
    `;

    el.eventLayer.querySelector("#finish-adventure").addEventListener("click", () => {
      clearInterval(countdownTimer);
      countdownTimer = null;
      cancelAnimationFrame(raf);

      el.eventLayer.innerHTML = "";

      endlessMode = true;
      hearts = MAX_HEARTS;
      invulnerableFrames = INVULNERABILITY_TIME;
      holdUntil = 0;

      pipes = [];
      boss = null;
      shots = [];
      enemyShots = [];
      bossTelegraph = null;
      bossCutscene = null;
      screenShake = 0;

      player.x = 220;
      player.y = (H - GROUND) * 0.5;
      player.vy = 0;
      player.rotation = 0;

      updateHUD();
      setMessage("Chế độ vô hạn bật! Bay tiếp và phá kỷ lục nhé ✦");
      burstOn(canvas, 45);
      sfx.sparkle();

      resumeWithCountdown(() => {
        state = "playing";
        lastTime = performance.now();
        raf = requestAnimationFrame(loop);
      });
    });
  }

  /* ==========================================
     GAME OVER
  ========================================== */

  function gameOver() {
    playMusic("bg");
    if (state !== "playing" && state !== "boss") return;

    state = "over";
    cancelAnimationFrame(raf);

    sfx.hit();
    saveBest();

    el.overlay?.classList.remove("hidden");

    const heading = el.overlay?.querySelector("h3");
    const paragraph = el.overlay?.querySelector(
      ".overlay-card > p:not(.overlay-kicker)"
    );

    if (heading) {
      heading.textContent = "A little rest?";
    }

    if (paragraph) {
      paragraph.textContent =
        `Bạn đã đạt ${score} điểm. Hãy thử lại để khám phá món quà tiếp theo nhé!`;
    }

    if (el.startGame) {
      el.startGame.textContent = "CHƠI LẠI ✨";
    }

    setMessage("Hành trình tạm dừng — hãy thử lại nhé.");
  }

  /* ==========================================
     DRAW BACKGROUND
  ========================================== */

  function drawTree(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = "#285744";

    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(0, -100 + i * 30);
      ctx.lineTo(-38 + i * 4, -30 + i * 25);
      ctx.lineTo(38 - i * 4, -30 + i * 25);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = "#f3f4e7";
    ctx.beginPath();
    ctx.moveTo(0, -100);
    ctx.lineTo(-12, -76);
    ctx.lineTo(0, -81);
    ctx.lineTo(12, -74);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, H);

    sky.addColorStop(0, "#163d39");
    sky.addColorStop(.58, "#54877d");
    sky.addColorStop(1, "#c2dacf");

    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(500, 140, 10, 500, 140, 380);

    glow.addColorStop(0, "#fff4d455");
    glow.addColorStop(1, "#fff4d400");

    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#9bbdb0";
    ctx.beginPath();
    ctx.moveTo(0, 340);
    ctx.lineTo(145, 190);
    ctx.lineTo(260, 320);
    ctx.lineTo(420, 160);
    ctx.lineTo(580, 330);
    ctx.lineTo(740, 185);
    ctx.lineTo(W, 340);
    ctx.lineTo(W, 480);
    ctx.lineTo(0, 480);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 12; i++) {
      drawTree(
        i * 95 - 15,
        390 + (i % 3) * 10,
        .65 + (i % 3) * .1
      );
    }

    ctx.fillStyle = "#f3f5e9";
    ctx.fillRect(0, H - GROUND, W, GROUND);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, H - GROUND, W, 4);

    for (let i = 0; i < 42; i++) {
      const x = (i * 137 + worldTime * .4) % W;
      const y = (i * 83) % (H - GROUND - 15);

      ctx.globalAlpha = .2 + (i % 4) * .12;
      ctx.fillStyle = "#fff";

      ctx.beginPath();
      ctx.arc(x, y, 1 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  /* ==========================================
     DRAW PLAYER
  ========================================== */

  function drawPlayer() {
    ctx.save();

    // Nhấp nháy khi đang được bảo vệ
    if (invulnerableFrames > 0) {
        const blink = Math.floor(invulnerableFrames / 7) % 2;

        if (blink === 0) {
            ctx.restore();
            return;
        }

        ctx.globalAlpha = 0.45;

        ctx.shadowColor = "#fff3a6";
        ctx.shadowBlur = 28;
    }

    ctx.translate(player.x, player.y);
    ctx.rotate(player.rotation);

    if (character.complete && character.naturalWidth > 0) {
        ctx.drawImage(character, -31, -31, 62, 62);
    } else {
        drawFallbackCharacter();
    }

    ctx.restore();
}

  function drawFallbackCharacter() {
    ctx.fillStyle = "#fff8e9";
    ctx.strokeStyle = "#d5c9b2";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.ellipse(0, 0, 25, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(-14, -21, 7, 15, -.3, 0, Math.PI * 2);
    ctx.ellipse(14, -21, 7, 15, .3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#453c35";
    ctx.beginPath();
    ctx.arc(-8, -2, 2.3, 0, Math.PI * 2);
    ctx.arc(8, -2, 2.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ef9b94";
    ctx.beginPath();
    ctx.arc(-15, 6, 4, 0, Math.PI * 2);
    ctx.arc(15, 6, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#675148";
    ctx.beginPath();
    ctx.arc(0, 5, 3, .1, Math.PI - .1);
    ctx.stroke();
  }

  /* ==========================================
     DRAW PIPES
  ========================================== */

  function drawPipePart(x, y, w, h, top) {
    const gradient = ctx.createLinearGradient(x, 0, x + w, 0);

    gradient.addColorStop(0, "#9d293b");
    gradient.addColorStop(.25, "#f8e8d0");
    gradient.addColorStop(.5, "#fff8e9");
    gradient.addColorStop(.75, "#f0d9c2");
    gradient.addColorStop(1, "#a52d40");

    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, w, h);

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    ctx.strokeStyle = "#bd3949";
    ctx.lineWidth = 12;

    for (let i = -h; i < w + h; i += 38) {
      ctx.beginPath();
      ctx.moveTo(x + i, y);
      ctx.lineTo(x + i + h, y + h);
      ctx.stroke();
    }

    ctx.restore();

    ctx.strokeStyle = "#fff5e4";
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);

    const capY = top ? y + h - 13 : y;

    ctx.fillStyle = "#a72c3e";
    ctx.fillRect(x - 5, capY, w + 10, 17);

    ctx.strokeStyle = "#ffe8d0";
    ctx.strokeRect(x - 5, capY, w + 10, 17);
  }

  function drawPipes() {
    pipes.forEach(p => {
      const top = p.center - p.gap / 2;
      const bottom = p.center + p.gap / 2;

      drawPipePart(p.x, 0, p.width, top, true);

      drawPipePart(
        p.x,
        bottom,
        p.width,
        H - GROUND - bottom,
        false
      );
    });
  }

  /* ==========================================
     DRAW BOSS AND PROJECTILES
  ========================================== */

  function drawBoss() {
  if (!boss) return;

  if (bossTelegraph) {
    ctx.save();
    ctx.strokeStyle = boss.phase === 2 ? "rgba(255, 110, 125, 0.85)" : "rgba(245, 213, 139, 0.8)";
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(bossTelegraph.fromX, bossTelegraph.fromY);
    ctx.lineTo(bossTelegraph.toX, bossTelegraph.toY);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(boss.x, boss.y);

  const aura = ctx.createRadialGradient(0, 0, 20, 0, 0, 125);
  if (boss.phase === 2) {
    aura.addColorStop(0, "rgba(255, 105, 120, 0.45)");
    aura.addColorStop(1, "rgba(255, 105, 120, 0)");
  } else {
    aura.addColorStop(0, "rgba(232, 255, 255, 0.42)");
    aura.addColorStop(1, "rgba(232, 255, 255, 0)");
  }
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 125, 0, Math.PI * 2);
  ctx.fill();

  if (bossFlash > 0) {
    ctx.filter = "brightness(1.8)";
  }

  if (bossSprite.complete && bossSprite.naturalWidth > 0) {
    const size = boss.radius * 2.35;
    ctx.drawImage(bossSprite, -size / 2, -size / 2, size, size);
  } else {
    ctx.fillStyle = "#f4faf4";
    ctx.strokeStyle = "#a5c6c3";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, boss.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  const barW = 190;
  const barX = boss.x - barW / 2;
  const barY = boss.y - boss.radius - 34;

  ctx.fillStyle = "#183d36";
  ctx.fillRect(barX, barY, barW, 11);

  ctx.fillStyle = boss.phase === 2 ? "#ff5c6c" : "#c84b59";
  ctx.fillRect(barX, barY, barW * Math.max(0, boss.hp / boss.maxHp), 11);

  ctx.fillStyle = "#fff8e9";
  ctx.font = "bold 11px Montserrat";
  ctx.textAlign = "center";
  ctx.fillText(boss.phase === 2 ? "BOSS ENRAGED" : "BOSS", boss.x, barY - 8);
}

function drawShots() {
    shots.forEach(s => {
      ctx.fillStyle = "#ffe7a0";
      ctx.shadowColor = "#fff0b0";
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    });

    enemyShots.forEach(s => {
      ctx.save();
      if (s.kind === "shard") {
        ctx.fillStyle = "#ffd6e0";
        ctx.strokeStyle = "#ff6b81";
      } else if (s.kind === "hail") {
        ctx.fillStyle = "#d9f4ff";
        ctx.strokeStyle = "#74c0fc";
      } else {
        ctx.fillStyle = "#edfaff";
        ctx.strokeStyle = "#9cc9d0";
      }
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawPlayerBossHp() {
    if (!boss || (state !== "boss" && state !== "victory")) return;

    const barW = 210;
    const barH = 12;
    const x = 28;
    const y = H - GROUND - 34;
    const ratio = Math.max(0, bossPlayerHp / BOSS_PLAYER_MAX_HP);

    ctx.save();
    ctx.fillStyle = "rgba(10, 31, 26, 0.78)";
    ctx.fillRect(x - 2, y - 2, barW + 4, barH + 4);

    ctx.fillStyle = ratio > 0.5 ? "#57d69a" : ratio > 0.25 ? "#f5c451" : "#ff6b7a";
    ctx.fillRect(x, y, barW * ratio, barH);

    ctx.strokeStyle = "rgba(245, 213, 139, 0.85)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 2, y - 2, barW + 4, barH + 4);

    ctx.fillStyle = "#fff8e9";
    ctx.font = "bold 11px Montserrat";
    ctx.textAlign = "left";
    ctx.fillText(`HP: ${Math.max(0, bossPlayerHp)} / ${BOSS_PLAYER_MAX_HP}`, x, y - 7);
    ctx.restore();
  }

  /* ==========================================
     RENDER
  ========================================== */

   function render() {
    ctx.save();
    if (screenShake > 0.2) {
      ctx.translate(
        (Math.random() - 0.5) * screenShake,
        (Math.random() - 0.5) * screenShake
      );
    }

    drawBackground();

    if (state === "playing" || state === "over" || state === "ready") {
      drawPipes();
    }

    if (state === "boss" || state === "boss-intro" || state === "victory") {
      drawBoss();
      drawShots();
      drawPlayerBossHp();
    }

    drawBossDeathCutscene();
    drawPlayer();
    ctx.restore();

    if (state === "ready") {
      ctx.fillStyle = "#fff8e9";
      ctx.font = "600 16px Montserrat";
      ctx.textAlign = "center";
      ctx.fillText("✦ TAP TO FLY ✦", W / 2, 75);
    }

    if (state === "playing") {
      ctx.fillStyle = "#fff8e9";
      ctx.font = "bold 28px Montserrat";
      ctx.textAlign = "center";
      ctx.shadowColor = "#17382c";
      ctx.shadowBlur = 8;
      ctx.fillText(score, W / 2, 48);
      ctx.shadowBlur = 0;
    }
  }

  function drawBossDeathCutscene() {
    if (state !== "boss-dying" || !bossCutscene) return;

    const t = bossCutscene.timer;
    const waveR = Math.min(260, t * 4.5);
    const waveAlpha = Math.max(0, 1 - t / 75);

    ctx.save();
    ctx.strokeStyle = `rgba(255, 234, 175, ${waveAlpha})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(bossCutscene.x, bossCutscene.y, waveR, 0, Math.PI * 2);
    ctx.stroke();

    bossCutscene.particles.forEach(p => {
      if (p.life <= 0) return;
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });

    if (t >= 26) {
      const scale = 0.55 + Math.min(0.65, (t - 26) / 55);
      const flapTop = Math.sin(t * 0.28) * 0.42;
      const flapBottom = Math.sin(t * 0.28 + 0.85) * 0.34;

      ctx.globalAlpha = Math.min(1, (t - 26) / 18);
      ctx.translate(bossCutscene.letterX, bossCutscene.letterY);
      ctx.scale(scale, scale);

      // 2 đôi cánh vẽ trước để nằm sau lưng bức thư
      const drawWingPair = (offsetY, lenX, heightY, angle, alpha) => {
        ctx.save();
        ctx.globalAlpha *= alpha;

        // Cánh trái
        ctx.save();
        ctx.translate(-34, offsetY);
        ctx.rotate(-angle);
        ctx.fillStyle = "#fff9ec";
        ctx.strokeStyle = "#e5c98c";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-lenX * 0.55, -heightY, -lenX, -heightY * 0.35);
        ctx.quadraticCurveTo(-lenX * 0.7, heightY * 0.45, 0, heightY * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Cánh phải
        ctx.save();
        ctx.translate(34, offsetY);
        ctx.rotate(angle);
        ctx.fillStyle = "#fff9ec";
        ctx.strokeStyle = "#e5c98c";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(lenX * 0.55, -heightY, lenX, -heightY * 0.35);
        ctx.quadraticCurveTo(lenX * 0.7, heightY * 0.45, 0, heightY * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.restore();
      };

      // Đôi cánh trên (chính) & đôi cánh dưới (nhỏ hơn, vẫy lệch pha)
      drawWingPair(-10, 62, 26, 0.22 + flapTop, 0.96);
      drawWingPair(10, 46, 18, -0.1 + flapBottom, 0.82);

      // Thân phong bì
      ctx.fillStyle = "#fff6e5";
      ctx.strokeStyle = "#d9a45c";
      ctx.lineWidth = 3;
      ctx.fillRect(-46, -30, 92, 60);
      ctx.strokeRect(-46, -30, 92, 60);

      ctx.beginPath();
      ctx.moveTo(-46, -30);
      ctx.lineTo(0, 6);
      ctx.lineTo(46, -30);
      ctx.stroke();

      ctx.fillStyle = "#c84b59";
      ctx.beginPath();
      ctx.arc(0, 4, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /* ==========================================
     UPDATE AND LOOP
  ========================================== */

  function update(dt) {
    worldTime += dt;
    // Đếm ngược thời gian bất tử
if (invulnerableFrames > 0) {
    invulnerableFrames -= dt;

    if (invulnerableFrames < 0) {
        invulnerableFrames = 0;
    }
}

    if (state === "playing") {
      if (performance.now() < holdUntil) {
    player.vy = 0;
    player.rotation = 0;
    return;
}

      player.vy += CONFIG.game.gravity * dt;
      player.y += player.vy * dt;

      player.rotation = Math.max(
        -.45,
        Math.min(.8, player.vy * .055)
      );

      updatePipes(dt);

      if (state !== "playing") return;

      if (
    invulnerableFrames <= 0 &&
    (
        player.y - player.radius < 0 ||
        player.y + player.radius > H - GROUND
    )
) {
    loseHeart();
}
    }

    if (state === "boss") {
      updateBoss(dt);
    }

    if (state === "boss-intro" || state === "boss-dying") {
      updateBossCutscene(dt);
    }
  }

  function loop(timestamp) {
    const activeStates = ["playing", "boss", "boss-intro", "boss-dying"];
    if (!activeStates.includes(state)) {
      render();
      return;
    }

    const rawDt = (timestamp - (lastTime || timestamp)) / 16.67;
    const dt = Math.max(0.25, Math.min(1.35, rawDt || 1));

    lastTime = timestamp;

    update(dt);
    render();

    if (activeStates.includes(state)) {
      raf = requestAnimationFrame(loop);
    }
  }

  /* ==========================================
     INPUT
  ========================================== */

  function gameInput(event) {
    if (event.type === "keydown") {
      if (!["Space", "ArrowUp", "KeyW"].includes(event.code)) return;
      if (event.repeat) return;

      event.preventDefault();
      playUnaClick();
    }

    if (state === "playing" || state === "boss") {
      flap();
    }
  }

  canvas.addEventListener("pointerdown", event => {
    event.preventDefault();
    gameInput(event);
  });

  document.addEventListener("keydown", gameInput);

  /* ==========================================
     BUTTONS
  ========================================== */

 
el.startGame?.addEventListener("click", async () => {
  playMusic("game");
  audio();
  cancelAnimationFrame(raf);
  state = "countdown";
  el.overlay?.classList.add("hidden");

  score = 0;
  gifts = 0;
  hearts = MAX_HEARTS;
  bossPlayerHp = BOSS_PLAYER_MAX_HP;
  invulnerableFrames = 0;
  holdUntil = 0;

  player.x = 220;
  player.y = (H - GROUND) * 0.5;
  player.vy = 0;
  player.rotation = 0;

  pipes = [];
  boss = null;
  shots = [];
  enemyShots = [];
  worldTime = 0;
  updateHUD();
  render();

  const gameFrame = document.querySelector(".flappy-frame");
  const gameHUD = document.querySelector(".flappy-hud");
  const gameActions = document.querySelector(".flappy-actions");

  if (gameFrame && gameHUD) gameFrame.appendChild(gameHUD);
  if (gameFrame && gameActions) gameFrame.appendChild(gameActions);

  const gameScreen = document.getElementById("games-area");
  try {
    if (gameScreen && !document.fullscreenElement) {
      await gameScreen.requestFullscreen();
    }
  } catch (error) {
    console.warn("Không thể bật toàn màn hình:", error);
  }

  startGameWithCountdown(() => {
    resetGame(true);
    flap();
  });
});


  el.pause?.addEventListener("click", () => {
    if (state === "playing" || state === "boss") {
      state = "paused";
      cancelAnimationFrame(raf);

      el.pause.textContent = "▶ Tiếp tục";
      setMessage("Đang tạm dừng.");
    } else if (state === "paused") {
      state = boss ? "boss" : "playing";

      el.pause.textContent = "Ⅱ Tạm dừng";
      setMessage("Tiếp tục hành trình!");

      lastTime = performance.now();
      raf = requestAnimationFrame(loop);
    }
  });

  el.sound?.addEventListener("click", () => {
    soundEnabled = !soundEnabled;

    el.sound.textContent = soundEnabled
      ? "♫ Âm thanh: bật"
      : "♪ Âm thanh: tắt";

    if (soundEnabled) {
      sfx.sparkle();
    }
  });

  /* ==========================================
     INITIALIZE
  ========================================== */

  updateHUD();
  render();

  setMessage("Mỗi cột mốc sẽ mở ra một điều bất ngờ.");

  console.info("Christmas Surprise — initialized.");
})();
