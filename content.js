const getURL = (p) => chrome.runtime.getURL(p);

const audios = [
    new Audio(getURL("resources/spedup.mp3")),
    new Audio(getURL("resources/nonspedup.mp3"))
];
audios.forEach(a => a.preload = "auto");

let sel;
const tryPlay = async () => {
    const idx = Math.floor(Math.random() * audios.length);
    sel = audios[idx];
    await sel.play();
};

const img = document.createElement("img");

function runJumpscare() {
    img.src = getURL("resources/pickle.png");
    img.alt = "Jumpscare Man";
    Object.assign(img.style, {
        position: "fixed",
        top: "5%",
        left: "5%",
        width: "95%",
        height: "95%",
        zIndex: String(2147483647),
        pointerEvents: "none"
    });

    // append when DOM ready (safe for pages without body yet)
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => (document.body || document.documentElement).appendChild(img), { once: true });
    } else {
        (document.body || document.documentElement).appendChild(img);
    }
}

function clearImage () {
    img.remove();
    sel.pause();
    sel.currentTime = 0;
}
/*
function checkVisible(elm) {
  var rect = elm.getBoundingClientRect();
  var viewHeight = Math.max(document.documentElement.clientHeight, window.innerHeight);
  return (rect.bottom > 0 || rect.top - viewHeight <= 0);
}

let reelEles = document.getElementsByClassName("html-div");
let reelCount = 0;

while (1) {
    if (checkVisible(reelEles[reelCount])) {
        if (Math.floor(Math.random() * 1000) === 1) {
            //setTimeout(() => runJumpscare(), 100);
            tryPlay();
            setTimeout(() => clearImage, 800);
        }
        reelCount++;
    }
    setTimeout(() => {}, 10);
}
*/

const REEL_SELECTOR = ".html-div";
const THRESHOLD = 0.5; // require 50% visible
const CHANCE = 0.2;  // ~0.1%

const io = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    const el = entry.target;
    if (el.dataset.jumpscareDone) continue;

    // If it's currently below threshold -> mark as gone invisible
    if (entry.intersectionRatio < THRESHOLD) {
      el.dataset.hasGoneInvisible = "1";
      continue;
    }

    // entry.intersectionRatio >= threshold
    // If element was initially visible on load and hasn't gone out yet, ignore
    if (el.dataset.initialVisible === "1" && el.dataset.hasGoneInvisible !== "1") {
      continue;
    }

    // Eligible: run chance and trigger once
    if (Math.random() < CHANCE) {
      tryPlay();
      runJumpscare();
      setTimeout(clearImage, 800);
    }

    el.dataset.jumpscareDone = "1";
    io.unobserve(el);
  }
}, { threshold: [THRESHOLD] });

function observeNewReels() {
  document.querySelectorAll(REEL_SELECTOR).forEach(el => {
    if (el.dataset.jumpscareObserved) return;
    el.dataset.jumpscareObserved = "1";

    // determine if element started visible (so we don't trigger immediately)
    const rect = el.getBoundingClientRect();
    const viewHeight = Math.max(document.documentElement.clientHeight, window.innerHeight);
    const elHeight = rect.height || (rect.bottom - rect.top);
    const visibleHeight = Math.max(0, Math.min(rect.bottom, viewHeight) - Math.max(rect.top, 0));
    el.dataset.initialVisible = (elHeight > 0 && (visibleHeight / elHeight) >= THRESHOLD) ? "1" : "0";
    // if it's already invisible, mark it as having been invisible so it can trigger immediately when visible
    if (el.dataset.initialVisible === "0") el.dataset.hasGoneInvisible = "1";

    io.observe(el);
  });
}

// observe current reels now
observeNewReels();

// watch for dynamically added reels
const mo = new MutationObserver((mutations) => {
  for (const m of mutations) {
    for (const node of m.addedNodes) {
      if (!(node instanceof HTMLElement)) continue;
      if (node.matches && node.matches(REEL_SELECTOR)) observeNewReels();
      if (node.querySelectorAll) node.querySelectorAll(REEL_SELECTOR).forEach(() => observeNewReels());
    }
  }
});
mo.observe(document.documentElement || document.body, { childList: true, subtree: true });