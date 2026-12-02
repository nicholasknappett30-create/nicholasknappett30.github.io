const menuButton = document.querySelector(".menu-button");
const navLinks = document.querySelector(".nav-links");

menuButton?.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
});

navLinks?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
  });
});

const skillTicker = document.querySelector(".ticker");
const tickerTrack = skillTicker?.querySelector(".ticker-track");
const tickerSource = tickerTrack?.querySelector(".ticker-group");

if (skillTicker && tickerTrack && tickerSource) {
  function fillSkillTicker() {
    tickerTrack.querySelectorAll('.ticker-group[aria-hidden="true"]').forEach((group) => group.remove());
    const groupWidth = tickerSource.getBoundingClientRect().width;
    if (!groupWidth) return;

    const groupCount = Math.max(2, Math.ceil(skillTicker.clientWidth / groupWidth) + 1);
    for (let index = 1; index < groupCount; index += 1) {
      const clone = tickerSource.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      tickerTrack.append(clone);
    }

    tickerTrack.style.setProperty("--ticker-shift", `-${groupWidth}px`);
  }

  fillSkillTicker();
  window.addEventListener("resize", fillSkillTicker);
  document.fonts.ready.then(fillSkillTicker);
}

let smoothScrollFrame;

function scrollToTarget(target) {
  cancelAnimationFrame(smoothScrollFrame);
  const startY = window.scrollY;
  const destination = Math.max(0, target.getBoundingClientRect().top + startY);
  const distance = destination - startY;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || Math.abs(distance) < 1) {
    window.scrollTo(0, destination);
    return;
  }

  const duration = Math.min(2400, Math.max(1400, Math.abs(distance) * 0.4));
  const startTime = performance.now();

  function animateScroll(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = progress < 0.5
      ? 4 * progress ** 3
      : 1 - ((-2 * progress + 2) ** 3) / 2;
    window.scrollTo(0, startY + distance * eased);

    if (progress < 1) {
      smoothScrollFrame = requestAnimationFrame(animateScroll);
    }
  }

  smoothScrollFrame = requestAnimationFrame(animateScroll);
}

window.addEventListener("wheel", () => cancelAnimationFrame(smoothScrollFrame), { passive: true });
window.addEventListener("touchstart", () => cancelAnimationFrame(smoothScrollFrame), { passive: true });
window.addEventListener("keydown", (event) => {
  if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key)) {
    cancelAnimationFrame(smoothScrollFrame);
  }
});

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
  if (!target) return;

  event.preventDefault();
  if (window.location.hash !== link.hash) history.pushState(null, "", link.hash);
  scrollToTarget(target);
});

window.addEventListener("popstate", () => {
  const targetId = window.location.hash ? decodeURIComponent(window.location.hash.slice(1)) : "top";
  const target = document.getElementById(targetId);
  if (target) scrollToTarget(target);
});

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

document.querySelectorAll(".reveal").forEach((element) => revealObserver.observe(element));

const basketballGame = document.querySelector(".basketball");
if (basketballGame) {
  const ball = document.querySelector("#basketball-ball");
  const rim = document.querySelector("#hoop-rim");
  const clock = document.querySelector("#shot-clock");
  const scoreDisplay = document.querySelector("#basketball-score");
  const result = document.querySelector("#game-result");
  const playButton = document.querySelector("#play-button");
  const retry = document.querySelector("#retry-button");
  const shotDuration = 10;
  let remaining = shotDuration;
  let score = 0;
  let startedAt = 0;
  let running = false;
  let ended = false;
  let dragging = false;
  let dropping = false;
  let dropFrame;
  let offsetX = 0;
  let offsetY = 0;
  let clockFrame;
  ball.style.pointerEvents = "none";

  function resetBall() {
    cancelAnimationFrame(dropFrame);
    dropping = false;
    ball.style.left = "120px";
    ball.style.bottom = "50px";
    ball.style.top = "auto";
  }

  function dropBall() {
    if (!running || ended) return;
    const gameRect = basketballGame.getBoundingClientRect();
    const ballRect = ball.getBoundingClientRect();
    const rimRect = rim.getBoundingClientRect();
    const rimTop = rimRect.top - gameRect.top;
    const rimBottom = rimRect.bottom - gameRect.top;
    const rimLeft = rimRect.left - gameRect.left + 3;
    const rimRight = rimRect.right - gameRect.left - 3;
    const ballWidth = ballRect.width;
    const ballHeight = ballRect.height;
    const ballLeft = ballRect.left - gameRect.left;
    let top = ballRect.top - gameRect.top;
    let previousTime = performance.now();
    let velocity = 0;
    let enteredRim = false;
    let scored = false;
    dropping = true;
    ball.style.bottom = "auto";
    ball.style.top = `${top}px`;
    ball.style.pointerEvents = "none";
    result.textContent = "Shot in motion";

    function fall(now) {
      if (!dropping || ended) return;
      const elapsed = Math.min((now - previousTime) / 1000, 0.05);
      previousTime = now;
      const previousTop = top;
      const previousBottom = previousTop + ballHeight;
      const nextTop = top + velocity * elapsed + 900 * elapsed * elapsed;
      const nextBottom = nextTop + ballHeight;
      velocity += 1800 * elapsed;
      top = nextTop;

      if (!enteredRim && previousBottom < rimTop && nextBottom >= rimTop) {
        enteredRim =
          ballLeft >= rimLeft &&
          ballLeft + ballWidth <= rimRight;
        if (!enteredRim) result.textContent = "Miss";
      }

      ball.style.top = `${top}px`;
      if (!scored && enteredRim && previousTop < rimBottom && nextTop >= rimBottom) {
        scored = true;
        score += 2;
        scoreDisplay.textContent = String(score);
        result.textContent = "Basket +2";
        playMadeShotSound();
      }

      if (nextTop >= gameRect.height - ballHeight - 18) {
        dropping = false;
        ball.style.pointerEvents = "";
        if (!scored) result.textContent = "Miss";
        return;
      }
      dropFrame = requestAnimationFrame(fall);
    }

    dropFrame = requestAnimationFrame(fall);
  }

  function playBuzzer() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const audio = new AudioContext();
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = "square";
      oscillator.frequency.value = 170;
      gain.gain.setValueAtTime(0.12, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.28);
      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.start();
      oscillator.stop(audio.currentTime + 0.28);
    } catch (_) {
      // The visual clock still works if browser audio is unavailable.
    }
  }

  function playMadeShotSound() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const audio = new AudioContext();
      const start = audio.currentTime;

      [740, 988].forEach((frequency, index) => {
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        const noteStart = start + index * 0.09;
        oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, noteStart);
        gain.gain.exponentialRampToValueAtTime(0.12, noteStart + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.22);
        oscillator.connect(gain);
        gain.connect(audio.destination);
        oscillator.start(noteStart);
        oscillator.stop(noteStart + 0.23);
      });
    } catch (_) {
      // Scoring still works when browser audio is unavailable.
    }
  }

  function endGame(message) {
    if (ended) return;
    ended = true;
    running = false;
    cancelAnimationFrame(clockFrame);
    cancelAnimationFrame(dropFrame);
    dropping = false;
    ball.style.pointerEvents = "";
    clock.textContent = "0.0";
    result.textContent = message;
    retry.disabled = false;
    retry.classList.add("visible");
    ball.setAttribute("aria-label", message);
    if (message === "Time — up") playBuzzer();
  }

  function updateClock(now) {
    if (!running || ended) return;
    remaining = Math.max(0, shotDuration - (now - startedAt) / 1000);
    clock.textContent = remaining.toFixed(1);
    if (remaining <= 0) {
      endGame("Time — up");
      return;
    }
    clockFrame = requestAnimationFrame(updateClock);
  }

  const haulFlowScene = document.querySelector(".haulflow");
  if (haulFlowScene) {
    const truck = haulFlowScene.querySelector(".truck");
    const pickups = haulFlowScene.querySelectorAll(".haul-pickup");
    let collecting = false;
    let collectionFrame;
    let restFrame;
    let restTimeout;
    let restInProgress = false;

    function animatePlaybackRate(animation, from, to, duration, onComplete) {
      const startTime = performance.now();

      function updateRate(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = progress * progress * (3 - 2 * progress);
        animation.playbackRate = from + (to - from) * eased;
        if (progress < 1) {
          restFrame = requestAnimationFrame(updateRate);
        } else {
          restFrame = null;
          onComplete();
        }
      }

      restFrame = requestAnimationFrame(updateRate);
    }

    function stopForRest() {
      if (restInProgress) return;
      const animation = truck.getAnimations().find((item) => item.animationName === "haul-drive-loop");
      if (!animation) return;

      restInProgress = true;
      truck.classList.add("resting");
      const cruisingRate = animation.playbackRate;

      animatePlaybackRate(animation, cruisingRate, 0, 650, () => {
        animation.pause();
        restTimeout = window.setTimeout(() => {
          animation.playbackRate = 0;
          animation.play();
          animatePlaybackRate(animation, 0, cruisingRate, 650, () => {
            truck.classList.remove("resting");
            restInProgress = false;
          });
        }, 1000);
      });
    }

    function collectPickups() {
      if (!collecting) return;
      const truckRect = truck.getBoundingClientRect();
      pickups.forEach((pickup) => {
        if (pickup.classList.contains("collected")) return;
        const pickupRect = pickup.getBoundingClientRect();
        const overlaps =
          truckRect.left < pickupRect.right &&
          truckRect.right > pickupRect.left &&
          truckRect.top < pickupRect.bottom &&
          truckRect.bottom > pickupRect.top;
        if (overlaps) {
          pickup.classList.add("collected");
          if (pickup.classList.contains("pickup-money")) stopForRest();
        }
      });
      collectionFrame = requestAnimationFrame(collectPickups);
    }

    truck.addEventListener("animationiteration", () => {
      truck.classList.remove("resting");
      restInProgress = false;
      pickups.forEach((pickup) => {
        pickup.classList.add("pickup-reset");
        pickup.classList.remove("collected");
      });
    });

    const sceneObserver = new IntersectionObserver(([entry]) => {
      collecting = entry.isIntersecting;
      if (collecting) {
        collectionFrame = requestAnimationFrame(collectPickups);
      } else {
        cancelAnimationFrame(collectionFrame);
      }
    });
    sceneObserver.observe(haulFlowScene);
  }

  function startGame() {
    cancelAnimationFrame(clockFrame);
    running = true;
    ended = false;
    remaining = shotDuration;
    startedAt = performance.now();
    score = 0;
    scoreDisplay.textContent = "0";
    clock.textContent = `${shotDuration.toFixed(1)}`;
    result.textContent = "Drag the ball through the hoop";
    playButton.classList.add("hidden");
    retry.classList.remove("visible");
    retry.disabled = true;
    ball.setAttribute("aria-label", "Drag the basketball through the hoop");
    resetBall();
    ball.style.pointerEvents = "";
    clockFrame = requestAnimationFrame(updateClock);
  }

  function setBallPosition(clientX, clientY) {
    const gameRect = basketballGame.getBoundingClientRect();
    const ballRect = ball.getBoundingClientRect();
    const x = Math.min(
      gameRect.width - ballRect.width,
      Math.max(0, clientX - gameRect.left - offsetX)
    );
    const y = Math.min(
      gameRect.height - ballRect.height,
      Math.max(0, clientY - gameRect.top - offsetY)
    );
    ball.style.left = `${x}px`;
    ball.style.top = `${y}px`;
    ball.style.bottom = "auto";
  }

  ball.addEventListener("pointerdown", (event) => {
    if (!running || ended || dropping) return;
    dragging = true;
    const ballRect = ball.getBoundingClientRect();
    offsetX = event.clientX - ballRect.left;
    offsetY = event.clientY - ballRect.top;
    ball.setPointerCapture(event.pointerId);
  });

  ball.addEventListener("pointermove", (event) => {
    if (!dragging || !running || ended || dropping) return;
    setBallPosition(event.clientX, event.clientY);
  });

  ball.addEventListener("pointerup", (event) => {
    if (!dragging) return;
    dragging = false;
    ball.releasePointerCapture(event.pointerId);
    if (!running || ended) return;
    dropBall();
  });

  playButton.addEventListener("click", startGame);
  retry.addEventListener("click", startGame);
}

if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.addEventListener("pageshow", () => {
  if (!window.location.hash) {
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    requestAnimationFrame(() => document.documentElement.style.removeProperty("scroll-behavior"));
  }
}, { once: true });
