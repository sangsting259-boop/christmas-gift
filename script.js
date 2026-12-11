
// ===================================
// CẤU HÌNH WEBSITE
// ===================================

const SECOND_PAGE_URL = "https://learningapps.org/watch?v=pkm987mxk26";

// Ngày mở quà: 25/12/2026
const UNLOCK_DATE = new Date("2026-12-25T00:00:00+07:00");

// ===================================
// CÁC PHẦN TỬ
// ===================================

const gift = document.getElementById("gift");
const giftLid = document.getElementById("gift-lid");
const letter = document.getElementById("letter");
const hint = document.getElementById("click-hint");

const modal = document.getElementById("usagi-modal");
const closeModal = document.getElementById("close-modal");

const nextLink = document.getElementById("next-link");

const snowContainer = document.getElementById("snow-container");
const starsContainer = document.getElementById("stars-container");

const music = document.getElementById("bg-music");
const musicButton = document.getElementById("music-toggle");

// ===================================
// KIỂM TRA NGÀY
// ===================================

function isUnlocked() {
    return Date.now() >= UNLOCK_DATE.getTime();
}

// ===================================
// HIỆU ỨNG ÁNH SÁNG
// ===================================

function createMagicParticles() {
    const rect = gift.getBoundingClientRect();

    for (let i = 0; i < 12; i++) {
        const particle = document.createElement("div");

        particle.className = "magic-particle";

        const symbols = ["✦", "✧", "✨", "❄"];

        particle.textContent =
            symbols[Math.floor(Math.random() * symbols.length)];

        particle.style.left =
            (rect.left + rect.width / 2 + Math.random() * 100 - 50) + "px";

        particle.style.top =
            (rect.top + rect.height / 2 + Math.random() * 60 - 30) + "px";

        particle.style.setProperty(
            "--move-x",
            (Math.random() * 240 - 120) + "px"
        );

        document.body.appendChild(particle);

        setTimeout(() => particle.remove(), 2000);
    }
}

// ===================================
// MỞ QUÀ TRONG 10 GIÂY
// ===================================

let giftOpened = false;

gift.addEventListener("click", function () {

    if (giftOpened) return;

    // Nếu chưa đến ngày mở quà
    if (!isUnlocked()) {

        gift.classList.remove("shake");

        void gift.offsetWidth;

        gift.classList.add("shake");

        modal.classList.add("show");

        return;
    }

    // Bắt đầu mở quà
    giftOpened = true;

    gift.classList.add("opening");

    hint.textContent = "🎁 MÓN QUÀ ĐANG ĐƯỢC MỞ...";

    const countdown = document.createElement("div");

    countdown.className = "opening-message";

    countdown.textContent = "Một chút phép màu đang đến... ✨";

    hint.after(countdown);

    createMagicParticles();

    // Các giai đoạn mở quà
    const stages = [
        [2000, "✨ Hộp quà đang rung lên..."],
        [4000, "🎀 Chiếc nơ đang được tháo ra..."],
        [6000, "🌟 Ánh sáng Giáng Sinh đang xuất hiện..."],
        [8000, "🎁 Sắp khám phá được bí mật rồi..."]
    ];

    stages.forEach(([time, message]) => {

        setTimeout(() => {

            countdown.textContent = message;

            createMagicParticles();

        }, time);

    });

    // Sau 10 giây mới hiện lời chúc
    setTimeout(() => {

        gift.classList.remove("opening");

        gift.classList.add("gift-complete");

        gift.style.pointerEvents = "none";

        countdown.remove();

        hint.style.display = "none";

        createMagicParticles();

        letter.classList.add("show");

        setTimeout(() => {

            letter.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });

        }, 400);

    }, 10000);

});

// ===================================
// ĐÓNG POPUP USAGI
// ===================================

closeModal.addEventListener("click", function () {
    modal.classList.remove("show");
});

modal.addEventListener("click", function (event) {

    if (event.target === modal) {
        modal.classList.remove("show");
    }

});

document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {
        modal.classList.remove("show");
    }

});

// ===================================
// LINK TRANG THỨ HAI
// ===================================

nextLink.addEventListener("click", function (event) {

    if (
        SECOND_PAGE_URL === "DAN_LINK_TRANG_THU_HAI" ||
        !SECOND_PAGE_URL.trim()
    ) {

        event.preventDefault();

        alert("Bạn chưa thêm link trang thứ hai!");

    } else {

        event.preventDefault();

        window.location.href = SECOND_PAGE_URL;

    }

});

// ===================================
// TUYẾT RƠI
// ===================================

function createSnowflake() {

    const snowflake = document.createElement("div");

    snowflake.classList.add("snowflake");

    const symbols = ["❄", "❅", "❆", "•"];

    snowflake.textContent =
        symbols[Math.floor(Math.random() * symbols.length)];

    const size = Math.random() * 13 + 6;

    const duration = Math.random() * 8 + 7;

    snowflake.style.left = Math.random() * 100 + "vw";

    snowflake.style.fontSize = size + "px";

    snowflake.style.opacity = Math.random() * 0.7 + 0.3;

    snowflake.style.animationDuration = duration + "s";

    snowContainer.appendChild(snowflake);

    setTimeout(() => snowflake.remove(), duration * 1000);

}

setInterval(createSnowflake, 180);

// ===================================
// ÁNH SAO LẤP LÁNH
// ===================================

function createStar() {

    const star = document.createElement("span");

    star.textContent = "✦";

    star.style.position = "fixed";

    star.style.left = Math.random() * 100 + "vw";

    star.style.top = Math.random() * 100 + "vh";

    star.style.color = "#f5d58b";

    star.style.fontSize = (Math.random() * 9 + 5) + "px";

    star.style.opacity = "0";

    star.style.pointerEvents = "none";

    star.style.transition = "opacity 1.5s";

    starsContainer.appendChild(star);

    requestAnimationFrame(() => {

        star.style.opacity = Math.random() * 0.7 + 0.2;

    });

    setTimeout(() => {

        star.style.opacity = "0";

        setTimeout(() => star.remove(), 1600);

    }, 1800);

}

setInterval(createStar, 350);

// ===================================
// NHẠC GIÁNG SINH
// ===================================

music.volume = 0.35;

async function playMusic() {

    try {

        await music.play();

        musicButton.classList.add("playing");

        musicButton.textContent = "🎵";

    } catch (error) {

        musicButton.textContent = "🔇";

        musicButton.classList.remove("playing");

    }

}

// Thử phát khi vào website
playMusic();

// Bật / tắt nhạc
musicButton.addEventListener("click", async () => {

    if (music.paused) {

        await playMusic();

    } else {

        music.pause();

        musicButton.textContent = "🔇";

        musicButton.classList.remove("playing");

    }

});

// Thử phát lại sau tương tác đầu tiên
document.addEventListener("pointerdown", () => {

    if (music.paused) {
        playMusic();
    }

}, { once: true });
