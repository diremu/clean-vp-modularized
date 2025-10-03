(function () {
  // Keep track of initialized players
  const players = new Set();

  function createControls(video) {
    const wrapper = document.createElement("div");
    wrapper.classList.add("clean-video-player");
    wrapper.setAttribute("id", "vp");
    wrapper.setAttribute("data-id", Math.random().toString(36).slice(2));
    wrapper.innerHTML = `
      <button
        id="autoBanner"
        class="autoplay-banner"
        aria-label="Unmute and start"
        hidden
      >
        <span class="pulser"></span>

        <span class="icon">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
            <g
              id="SVGRepo_tracerCarrier"
              stroke-linecap="round"
              stroke-linejoin="round"
            ></g>
            <g id="SVGRepo_iconCarrier">
              <path
                d="M19 6C20.5 7.5 21 10 21 12C21 14 20.5 16.5 19 18M16 8.99998C16.5 9.49998 17 10.5 17 12C17 13.5 16.5 14.5 16 15M3 10.5V13.5C3 14.6046 3.5 15.5 5.5 16C7.5 16.5 9 21 12 21C14 21 14 3 12 3C9 3 7.5 7.5 5.5 8C3.5 8.5 3 9.39543 3 10.5Z"
                stroke="#fff"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              ></path>
            </g>
          </svg>
        </span>
        <span class="text">Your video is playing<br />Click to unmute</span>
      </button>

      <video playsinline autoplay preload="metadata"></video>
      <div id="resumePanel" class="resume-panel" hidden aria-hidden="true">
        <button id="resumeBtn" class="resume-btn">Resume</button>
        <button id="restartBtn" class="resume-btn resume-restart">
          Restart
        </button>
      </div>

      <div class="video-blur" id="loadingBlur" aria-hidden="true">
        <div
          class="spinner"
          role="status"
          aria-label="Loading"
          aria-hidden="true"
        >
          <div class="ring"></div>
        </div>
      </div>
      <div class="controls">
        <div class="group" style="margin-right: 5px">
          <button
            class="btn"
            data-action="play"
            title="Play/Pause"
            aria-label="Play"
          >
            <svg viewBox="0 0 24 24" data-icon="play"></svg>
          </button>
          <div class="vol-wrap">
            <button
              class="btn"
              data-action="volume"
              title="Mute/Unmute"
              aria-label="Volume"
            >
              <svg viewBox="0 0 24 24" data-icon="vol"></svg>
            </button>
            <div class="vol-pop" id="volpop">
              <input
                id="volrange"
                type="range"
                min="0"
                max="1"
                step="0.01"
                value="1"
                orient="vertical"
                aria-label="Volume slider"
              />
            </div>
          </div>
        </div>

        <div class="bar" id="progress">
          <div class="buffered"></div>
          <div class="played"></div>
        </div>

        <div class="group" style="margin-left: 5px">
          <button class="btn" data-action="loop" title="Loop" aria-label="Loop">
            <svg viewBox="0 0 24 24" data-icon="loop"></svg>
          </button>
          <button
            class="btn"
            data-action="fullscreen"
            title="Fullscreen"
            aria-label="Fullscreen"
          >
            <svg viewBox="0 0 24 24" data-icon="fs"></svg>
          </button>
        </div>
      </div>

      <div class="hovercard" id="hovercard">
        <div class="row">
          <strong data-ref="hc-time">00:00</strong>
          <span data-ref="hc-point">0%</span>
        </div>
        <canvas id="hoverGraph" width="260" height="90"></canvas>
        <div class="meta" data-ref="hc-meta">Retention 0% • Plays 0</div>
      </div>
    `;

    document.querySelectorAll(".clean-video-player").forEach((el, j) => {
      // move all the attributes over
      for (let i = 0; i < el.attributes.length; i++) {
        wrapper.setAttribute(
          el.attributes.item(i).name,
          el.attributes.item(i).value
        );
      }
      wrapper.className += " player";
      el.replaceWith(wrapper);

      return wrapper;
    });
  }

  defineOperation = () => {
    const K = (k) => `vp:${id}:${k}`;
    const persist = (k, val) => {
      try {
        localStorage.setItem(K(k), JSON.stringify(val));
      } catch {}
    };
    const load = (k) => {
      try {
        const s = localStorage.getItem(K(k));
        return s ? JSON.parse(s) : null;
      } catch {
        return null;
      }
    };
    const $ = (s, el = document) => el.querySelector(s);
    const playerEl = $("#vp");
    const urlParams = new URLSearchParams(location.search);
    const fgParam = urlParams.get("fg") || urlParams.get("foreground");
    if (fgParam) {
      try {
        const f = decodeURIComponent(fgParam.trim());
        if (
          /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(f) ||
          /^rgba?\(/i.test(f) ||
          /^[a-z]+$/i.test(f)
        ) {
          document.documentElement.style.setProperty("--fg", f);
        }
      } catch (e) {}
    }
    const colorParam = urlParams.get("color") || urlParams.get("accent");
    const bannerParam =
      urlParams.get("banner") ||
      urlParams.get("autobanner") ||
      urlParams.get("autobanner_text");
    if (bannerParam) {
      try {
        const decoded = decodeURIComponent(bannerParam.trim());
        const lines = decoded.split("\n").join("|").split("|");
        const esc = (s) =>
          String(s)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
        const bannerTextEl = document.querySelector("#autoBanner .text");
        if (bannerTextEl) bannerTextEl.innerHTML = lines.map(esc).join("<br/>");
      } catch (e) {}
    }

    function hexToRgb(hex) {
      hex = hex.replace("#", "");
      if (hex.length === 3)
        hex = hex
          .split("")
          .map((ch) => ch + ch)
          .join("");
      const n = parseInt(hex, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    if (colorParam) {
      try {
        const c = decodeURIComponent(colorParam.trim());
        if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c)) {
          document.documentElement.style.setProperty("--accent", c);
          const [r, g, b] = hexToRgb(c);
          document.documentElement.style.setProperty(
            "--accent-rgb",
            `${r}, ${g}, ${b}`
          );
          document.documentElement.style.setProperty(
            "--accent-alpha",
            `rgba(${r}, ${g}, ${b}, 0.85)`
          );
          document.documentElement.style.setProperty(
            "--accent-strong",
            `rgba(${r}, ${g}, ${b}, 1)`
          );
        }
      } catch (e) {}
    }
    const src =
      urlParams.get("src") ||
      playerEl.dataset.src ||
      "https://ia801903.us.archive.org/32/items/BigBuckBunny_328/BigBuckBunny_512kb.mp4";
    const autoplayPref =
      (urlParams.get("autoplay") ?? playerEl.dataset.autoplay) === "true";
    const loopPref =
      (urlParams.get("loop") ?? playerEl.dataset.loop) === "true";
    const analyticsOn = (playerEl.dataset.analytics || "off") === "on";
    const showChart = (playerEl.dataset.retentionChart || "off") === "on";
    const id = playerEl.dataset.id || src;
    const v = $("video", playerEl);

    (function () {
      const panel = document.getElementById("resumePanel");
      const resumeBtn = document.getElementById("resumeBtn");
      const restartBtn = document.getElementById("restartBtn");
      const AUTO_HIDE_MS = 20000;
      let resumeHideTimer = null;

      const saveState = () => {
        try {
          persist("time", Math.floor(v.currentTime || 0));
          persist("wasPlaying", !v.paused);
        } catch {}
      };

      window.addEventListener("beforeunload", saveState);
      window.addEventListener("pagehide", saveState);

      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") {
          saveState();
        } else {
          setTimeout(() => {
            checkAndShowResume();
          }, 500);
        }
      });

      function hideResumeImmediate() {
        if (resumeHideTimer) {
          clearTimeout(resumeHideTimer);
          resumeHideTimer = null;
        }
        if (panel) {
          panel.classList.remove("show");
          setTimeout(() => {
            panel.setAttribute("hidden", "");
            panel.setAttribute("aria-hidden", "true");
          }, 180);
        }
      }

      function checkAndShowResume() {
        const savedTime = load("time");
        const currentTime = v.currentTime || 0;

        console.log("Debug - Resume Check:");
        console.log("- Saved time:", savedTime);
        console.log("- Video duration:", v.duration);
        console.log("- Condition 1 (>=10):", savedTime >= 10);
        console.log(
          "- Condition 2 (< duration-5):",
          savedTime < v.duration - 5
        );
        if (
          savedTime &&
          v.duration &&
          savedTime >= 10 &&
          savedTime < v.duration - 5
        ) {
          console.log("SHOWING RESUME PANEL");
          showResume(savedTime);
        } else {
          console.log("NOT showing resume panel - conditions not met");
        }
      }

      function showResume(timeTo) {
        if (!panel) return;
        const banner = document.getElementById("autoBanner");
        if (banner && !banner.hidden) {
          banner.setAttribute("hidden", "");
        }
        v.pause();
        panel.removeAttribute("hidden");
        panel.setAttribute("aria-hidden", "false");
        resumeBtn.textContent = `Resume at ${formatTime(timeTo)}`;
        resumeBtn.dataset.time = String(timeTo);

        requestAnimationFrame(() => {
          panel.classList.add("show");
        });

        if (resumeHideTimer) clearTimeout(resumeHideTimer);
        resumeHideTimer = setTimeout(hideResumeImmediate, AUTO_HIDE_MS);
      }

      function formatTime(s) {
        if (!isFinite(s) || s < 0) return "00:00";
        const m = String(Math.floor(s / 60)).padStart(2, "0");
        const ss = String(Math.floor(s % 60)).padStart(2, "0");
        return `${m}:${ss}`;
      }

      resumeBtn &&
        resumeBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const t = Number(resumeBtn.dataset.time || load("time") || 0);
          try {
            v.currentTime = Math.max(
              0,
              Math.min(t, (v.duration || Infinity) - 1)
            );
          } catch {}
          attemptPlay();
          hideResumeImmediate();
          persist("time", 0);
        });

      restartBtn &&
        restartBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          try {
            v.currentTime = 0;
          } catch {}
          attemptPlay();
          hideResumeImmediate();
          persist("time", 0);
        });

      v.addEventListener("play", () => {
        hideResumeImmediate();
      });

      v.addEventListener("click", () => {
        hideResumeImmediate();
      });

      // Check for resume on page load
      window.addEventListener("load", () => {
        setTimeout(() => {
          if (v.readyState >= 1) {
            checkAndShowResume();
          }
        }, 1000);
      });

      let saveInterval;
      v.addEventListener("play", () => {
        saveInterval = setInterval(() => {
          if (!v.paused && v.currentTime > 5) {
            persist("time", Math.floor(v.currentTime));
          }
        }, 30000);
      });

      v.addEventListener("pause", () => {
        if (saveInterval) {
          clearInterval(saveInterval);
          saveInterval = null;
        }
        if (v.currentTime > 5) {
          persist("time", Math.floor(v.currentTime));
        }
      });
    })();
    (function () {
      const adjustAspect = () => {
        try {
          const vw = v.videoWidth || 16;
          const vh = v.videoHeight || 9;
          if (vw && vh) {
            const ratio = `${vw}/${vh}`;
            // playerEl.style.aspectRatio = ratio;
          }
        } catch (err) {}
      };
      v.addEventListener("loadedmetadata", adjustAspect);
      window.addEventListener("resize", () => {
        adjustAspect();
        if (document.getElementById("hovercard"))
          document.getElementById("hovercard").style.display = "none";
      });
      setTimeout(adjustAspect, 50);
    })();
    const blurEl = document.getElementById("loadingBlur");
    const banner = document.getElementById("autoBanner");

    let bannerHidden = true;
    let lastBannerCheck = 0;
    const BANNER_CHECK_INTERVAL = 1000;
    let bannerShowTimer = null;
    const BANNER_DEBOUNCE = 400;

    function showBannerIfMutedAndReady() {
      const now = Date.now();
      if (now - lastBannerCheck < BANNER_CHECK_INTERVAL) return;
      lastBannerCheck = now;

      const readyToConsider =
        v.currentTime > 0 && !v.paused && v.muted && v.readyState >= 3;
      const blurHidden = !blurEl || blurEl.classList.contains("hide");

      if (!readyToConsider || !blurHidden) {
        if (bannerShowTimer) {
          clearTimeout(bannerShowTimer);
          bannerShowTimer = null;
        }
        if (!bannerHidden) {
          banner.setAttribute("hidden", "");
          bannerHidden = true;
        }
        return;
      }

      if (bannerHidden) {
        if (bannerShowTimer) clearTimeout(bannerShowTimer);
        bannerShowTimer = setTimeout(() => {
          if (
            v.currentTime > 0 &&
            !v.paused &&
            v.muted &&
            v.readyState >= 3 &&
            (!blurEl || blurEl.classList.contains("hide"))
          ) {
            banner.removeAttribute("hidden");
            bannerHidden = false;
          }
          bannerShowTimer = null;
        }, BANNER_DEBOUNCE);
      }
    }
    const hideBanner = () => {
      if (banner && !bannerHidden) {
        banner.setAttribute("hidden", "");
        bannerHidden = true;
      }
    };

    v.addEventListener("playing", () => {
      setTimeout(showBannerIfMutedAndReady, 500);
    });

    v.addEventListener("timeupdate", () => {
      showBannerIfMutedAndReady();
    });

    let lastBannerClick = 0;
    banner &&
      banner.addEventListener("click", (e) => {
        const now = Date.now();
        if (now - lastBannerClick < 1000) return;
        lastBannerClick = now;

        hideBanner();
        v.muted = false;
        attemptPlay();
      });

    function hideBootOnce() {
      if (!blurEl) return;
      blurEl.classList.add("hide");
    }
    const rvfc = v.requestVideoFrameCallback?.bind(v);
    if (rvfc) {
      rvfc(() => requestAnimationFrame(hideBootOnce));
    } else {
      v.addEventListener(
        "loadeddata",
        () => requestAnimationFrame(hideBootOnce),
        {
          once: true,
        }
      );
    }

    let uiState = {
      blurred: true,
    };
    let rafId = 0;

    function bufferedAheadSec() {
      try {
        if (
          !Number.isFinite(v.currentTime) ||
          !v.buffered ||
          v.buffered.length === 0
        )
          return 0;

        for (let i = 0; i < v.buffered.length; i++) {
          const start = v.buffered.start(i);
          const end = v.buffered.end(i);
          if (v.currentTime >= start && v.currentTime <= end) {
            return Math.max(0, end - v.currentTime);
          }
        }
        return 0;
      } catch {
        return 0;
      }
    }
    let lastBufferState = false;
    let bufferStateChangeTime = 0;
    const BUFFER_STABLE_DELAY = 500;

    function isWellBuffered() {
      const ahead = bufferedAheadSec();
      const dur = Number.isFinite(v.duration) ? v.duration : 0;
      const targetBuffer = dur > 60 ? 5 : 3;
      const isBuffered = ahead >= targetBuffer || v.readyState >= 4;
      const now = Date.now();
      if (isBuffered !== lastBufferState) {
        if (now - bufferStateChangeTime > BUFFER_STABLE_DELAY) {
          lastBufferState = isBuffered;
          bufferStateChangeTime = now;
        }
      }

      return lastBufferState;
    }

    function reevaluateBufferedUI() {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const shouldBlur = !isWellBuffered();
        if (uiState.blurred !== shouldBlur) {
          setBlur(shouldBlur);
        }
      });
    }

    function wellBuffered() {
      const ahead = bufferedAheadSec();
      const dur = Number.isFinite(v.duration) ? v.duration : 0;
      const target = Math.min(10, Math.max(3, dur * 0.05));
      const SHOW_AT = target * 0.7;
      const HIDE_AT = target * 1.3;
      return {
        ahead,
        target,
        SHOW_AT,
        HIDE_AT,
      };
    }

    function setBlur(on) {
      if (uiState.blurred === on) return;
      uiState.blurred = on;
      if (on) blurEl.classList.remove("hide");
      else blurEl.classList.add("hide");
    }

    window.reevaluateBufferUI = reevaluateBufferedUI;

    v.addEventListener("waiting", () => setBlur(true));
    v.addEventListener("seeking", () => setBlur(true));
    v.addEventListener("stalled", () => setBlur(true));

    v.addEventListener("canplay", reevaluateBufferedUI);
    v.addEventListener("canplaythrough", reevaluateBufferedUI);
    v.addEventListener("playing", reevaluateBufferedUI);

    let lastProgressCheck = 0;
    v.addEventListener("progress", () => {
      const now = Date.now();
      if (now - lastProgressCheck > 250) {
        lastProgressCheck = now;
        reevaluateBufferedUI();
      }
    });

    v.addEventListener("timeupdate", () => {
      reevaluateBufferedUI();
      showBannerIfMutedAndReady();
    });
    [
      "progress",
      "timeupdate",
      "canplay",
      "canplaythrough",
      "playing",
      "loadeddata",
      "loadedmetadata",
    ].forEach((e) => {
      v.addEventListener(e, reevaluateBufferedUI);
    });

    v.addEventListener("playing", showBannerIfMutedAndReady);
    v.addEventListener("timeupdate", showBannerIfMutedAndReady);
    banner &&
      banner.addEventListener("click", () => banner.setAttribute("hidden", ""));
    document
      .querySelector('[data-action="volume"]')
      .addEventListener(
        "click",
        () => banner && banner.setAttribute("hidden", "")
      );

    let METRICS = {
      R: [0],
      P: [0],
    };
    let watchTicks = [];
    let playTimer = null,
      lastSecond = -1;
    let pending = new Map();

    async function fetchAggregate() {
      if (!Number.isFinite(v.duration) || v.duration <= 0) return;
      const dur = Math.max(1, Math.ceil(v.duration || 0));
      try {
        const res = await fetch(
          `/api/retention?src=${encodeURIComponent(src)}&dur=${dur}`,
          {
            cache: "no-store",
          }
        );
        if (!res.ok) return;
        const data = await res.json();
        const agg = (data.ticks || []).slice(0, dur);
        while (agg.length < dur) agg.push(0);
        METRICS.P = agg;
        const maxRef =
          data.maxRef > 0
            ? data.maxRef
            : agg[0] > 0
            ? agg[0]
            : Math.max(1, ...agg);
        METRICS.R = agg.map((v) => Math.max(0, Math.min(1, v / maxRef)));
        drawHoverGraph(lastHoverIdx);
      } catch (e) {
        /* silent */
      }
    }

    function initMetrics() {
      const N = Math.max(1, Math.ceil(v.duration || 0));
      watchTicks = new Array(N).fill(0);
      METRICS = {
        R: new Array(N).fill(0),
        P: new Array(N).fill(0),
      };
      fetchAggregate();
    }

    function sampleTick() {
      if (!Number.isFinite(v.currentTime)) return;
      const s = Math.max(
        0,
        Math.min(watchTicks.length - 1, Math.floor(v.currentTime))
      );
      if (lastSecond === s || lastSecond === -1) {
        watchTicks[s] += 1;
        pending.set(s, (pending.get(s) || 0) + 1);
      }
      lastSecond = s;
    }

    function startTimer() {
      if (!playTimer) playTimer = setInterval(sampleTick, 1000);
    }

    function stopTimer() {
      if (playTimer) {
        clearInterval(playTimer);
        playTimer = null;
      }
    }

    async function flushPending(immediate = false) {
      if (pending.size === 0) return;
      const ticks = Array.from(pending.entries()).map(([s, c]) => ({
        s,
        c,
      }));
      pending.clear();
      try {
        await fetch("/api/retention", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            src,
            dur: watchTicks.length,
            ticks,
          }),
        });
        if (immediate) await fetchAggregate();
        else fetchAggregate();
      } catch {}
    }
    v.addEventListener("loadedmetadata", initMetrics);
    v.addEventListener("play", () => {
      lastSecond = -1;
      startTimer();
    });
    v.addEventListener("pause", () => {
      stopTimer();
      flushPending();
    });
    v.addEventListener("seeking", () => {
      lastSecond = -1;
    });
    v.addEventListener("ended", async () => {
      stopTimer();
      sampleTick();
      await flushPending(true);
    });

    window.addEventListener("pagehide", () => {
      if (!navigator.sendBeacon || pending.size === 0) return;
      const payload = JSON.stringify({
        src,
        dur: watchTicks.length,
        ticks: Array.from(pending.entries()).map(([s, c]) => ({
          s,
          c,
        })),
      });
      navigator.sendBeacon(
        "/api/retention",
        new Blob([payload], {
          type: "application/json",
        })
      );
    });
    v.src = src;
    v.controls = false;
    v.loop = loopPref;
    const btnPlay = $('[data-action="play"]', playerEl);
    const btnVol = $('[data-action="volume"]', playerEl);
    const btnLoop = $('[data-action="loop"]', playerEl);
    const btnFS = $('[data-action="fullscreen"]', playerEl);
    const bar = $("#progress", playerEl);
    const played = $(".played", bar);
    const buff = $(".buffered", bar);
    const volWrap = playerEl.querySelector(".vol-wrap");
    const volPop = $("#volpop", playerEl);
    const volRange = $("#volrange", playerEl);
    let hovering = false;
    let dragging = false;
    let hideTimeout = null;

    function dissolveBootBlur() {
      const bootBlur = document.getElementById("loadingBlur");
      if (!bootBlur) return;
      bootBlur.classList.add("hide");
      bootBlur.addEventListener("transitionend", () => bootBlur.remove(), {
        once: true,
      });
    }

    const isFocused = () => document.activeElement === volRange;
    let lastMuted = true;

    function emitMuteState() {
      const nowMuted = v.muted || v.volume === 0;
      if (nowMuted !== lastMuted) {
        emit(nowMuted ? "mute" : "unmute", {
          id,
          src,
        });
        lastMuted = nowMuted;
      }
    }

    btnVol &&
      btnVol.addEventListener("click", () => {
        emitMuteState();
      });
    v.addEventListener("volumechange", emitMuteState);

    function onFSChange() {
      const on = !!(
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        v.webkitDisplayingFullscreen
      );
      playerEl.dataset.fullscreen = on ? "1" : "0";
      syncFSIcon();
      document.documentElement.classList.toggle(
        "native-fs",
        !!v.webkitDisplayingFullscreen
      );
      emit(on ? "fullscreen_enter" : "fullscreen_exit", {
        id,
        src,
      });
    }
    document.addEventListener("fullscreenchange", onFSChange);
    document.addEventListener("webkitfullscreenchange", onFSChange);
    v.addEventListener("webkitbeginfullscreen", onFSChange);
    v.addEventListener("webkitendfullscreen", onFSChange);
    let sentComplete = false;
    v.addEventListener("timeupdate", () => {
      if (!sentComplete && v.duration && v.currentTime / v.duration >= 0.95) {
        emit("ended", {
          id,
          src,
          progressPct: 100,
        });
        sentComplete = true;
      }
    });
    v.addEventListener("ended", () => {
      sentComplete = true;
      emit("ended", {
        id,
        src,
        progressPct: 100,
      });
    });

    const updateVolVis = () => {
      if (hovering || dragging || isFocused()) {
        clearTimeout(hideTimeout);
        volPop.classList.add("show");
      } else {
        clearTimeout(hideTimeout);
        hideTimeout = setTimeout(() => volPop.classList.remove("show"), 80);
      }
    };

    const onEnter = (e) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      hovering = true;
      updateVolVis();
    };
    const onLeave = (e) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      hovering = false;
      updateVolVis();
    };

    btnVol && btnVol.addEventListener("pointerenter", onEnter);
    btnVol && btnVol.addEventListener("pointerleave", onLeave);
    volPop && volPop.addEventListener("pointerenter", onEnter);
    volPop && volPop.addEventListener("pointerleave", onLeave);

    volRange &&
      volRange.addEventListener("pointerdown", (e) => {
        dragging = true;
        updateVolVis();
        try {
          volRange.setPointerCapture(e.pointerId);
        } catch {}
      });
    const endDrag = (e) => {
      dragging = false;
      if (e && e.pointerType === "mouse") {
        volRange.blur();
      }
      updateVolVis();
    };
    volRange && volRange.addEventListener("pointerup", endDrag);
    volRange && volRange.addEventListener("pointercancel", endDrag);

    volRange && volRange.addEventListener("focus", updateVolVis);
    volRange && volRange.addEventListener("blur", updateVolVis);

    document.addEventListener("pointerdown", (e) => {
      if (volPop.classList.contains("show") && !volWrap.contains(e.target))
        volPop.classList.remove("show");
    });

    volRange &&
      volRange.addEventListener("input", () => {
        const val = parseFloat(volRange.value);
        v.volume = Number.isFinite(val) ? val : 1;
        v.muted = v.volume === 0;
        syncVolIcon();
      });

    btnVol &&
      btnVol.addEventListener("click", (e) => {
        e.stopPropagation();
        v.muted = !v.muted;
        syncVolIcon();
        volRange.value = v.muted ? 0 : v.volume;
        updateVolVis();
        btnVol.blur();
      });

    v.addEventListener("volumechange", () => {
      if (!document.activeElement || document.activeElement !== volRange) {
        volRange.value = v.muted ? 0 : isFinite(v.volume) ? v.volume : 1;
      }
      syncVolIcon();
    });

    v.addEventListener("loadedmetadata", () => {
      volRange.value = v.muted ? 0 : isFinite(v.volume) ? v.volume : 1;
    });

    const hc = $("#hovercard");
    const hcTime = $('[data-ref="hc-time"]', hc);
    const hcPoint = $('[data-ref="hc-point"]', hc);
    const hcMeta = $('[data-ref="hc-meta"]', hc);
    const hcCanvas = $("#hoverGraph");
    const hcCtx = hcCanvas.getContext && hcCanvas.getContext("2d");

    const safeNow = () =>
      performance && performance.now ? performance.now() : Date.now();
    const format = (s) => {
      if (!isFinite(s) || s < 0) return "00:00";
      const m = String(Math.floor(s / 60)).padStart(2, "0");
      const ss = String(Math.floor(s % 60)).padStart(2, "0");
      return `${m}:${ss}`;
    };
    const attemptPlay = () => {
      try {
        const p = v.play();
        if (p && p.catch) p.catch(() => {});
      } catch {}
    };

    const ICONS = {
      play: `<svg class="play" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`,
      pause: `<svg class="pause" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>`,
      vol: `<svg class="volume" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>`,
      mute: `<svg class="mute" viewBox="0 0 24 24" fill="currentColor"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>`,
      loopOn: `<svg class="on" viewBox="0 0 24 24" fill="currentColor"><path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z"/></svg>`,
      loopOff: `<svg class="off" viewBox="0 0 24 24" fill="currentColor"><path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z" opacity="0.5"/></svg>`,
      fsEnter: `<svg class="enter" viewBox="0 0 24 24" fill="currentColor"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>`,
      fsExit: `<svg class="exit" viewBox="0 0 24 24" fill="currentColor"><path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z"/></svg>`,
    };
    const setIcon = (el, name) => {
      if (!el) return;
      el.innerHTML = ICONS[name] || "";
    };

    const syncPlayIcon = () => setIcon(btnPlay, v.paused ? "play" : "pause");
    const syncVolIcon = () =>
      setIcon(btnVol, v.muted || v.volume === 0 ? "mute" : "vol");
    const syncLoopVis = () => setIcon(btnLoop, v.loop ? "loopOn" : "loopOff");

    const isFullscreen = () =>
      playerEl.dataset.fullscreen === "1" || !!document.fullscreenElement;
    const syncFSIcon = () =>
      setIcon(btnFS, isFullscreen() ? "fsExit" : "fsEnter");
    document.addEventListener("fullscreenchange", () => {
      syncFSIcon();
    });
    document.addEventListener("webkitfullscreenchange", () => {
      syncFSIcon();
    });

    window.addEventListener("resize", syncFSIcon);

    const updateTimeUI = () => {
      const dur =
        Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 1;
      played.style.width = (v.currentTime / dur) * 100 + "%";
      try {
        const end =
          v.buffered && v.buffered.length
            ? v.buffered.end(v.buffered.length - 1)
            : 0;
        buff.style.width = Math.min(100, (end / dur) * 100) + "%";
      } catch {
        buff.style.width = "0%";
      }
    };

    ["pointerdown", "mousedown", "touchstart", "click"].forEach((evt) => {
      bar.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
      });
    });

    let isFS = false;
    async function enterFS() {
      if (playerEl.requestFullscreen) playerEl.requestFullscreen();
      else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
    }
    async function exitFS() {
      if (document.fullscreenElement) await document.exitFullscreen();
    }

    function syncFSState() {
      const on = !!(
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        v.webkitDisplayingFullscreen
      );
      playerEl.dataset.fullscreen = on ? "1" : "0";
      syncFSIcon();
      document.documentElement.classList.toggle(
        "native-fs",
        !!v.webkitDisplayingFullscreen
      );
    }

    btnFS &&
      (btnFS.onclick = async () => {
        try {
          if (
            document.fullscreenElement ||
            document.webkitFullscreenElement ||
            v.webkitDisplayingFullscreen
          ) {
            if (document.exitFullscreen) await document.exitFullscreen();
          } else {
            if (playerEl.requestFullscreen) playerEl.requestFullscreen();
            else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
          }
        } catch {}
      });

    document.addEventListener("fullscreenchange", syncFSState);
    document.addEventListener("webkitfullscreenchange", syncFSState);
    v.addEventListener("webkitbeginfullscreen", syncFSState);
    v.addEventListener("webkitendfullscreen", syncFSState);

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setTimeout(syncFSState, 0);
    });

    btnPlay && (btnPlay.onclick = () => (v.paused ? attemptPlay() : v.pause()));
    btnLoop &&
      (btnLoop.onclick = () => {
        v.loop = !v.loop;
        try {
          localStorage.setItem(`vp:${id}:loop`, JSON.stringify(v.loop));
        } catch {}
        syncLoopVis();
      });
    v.addEventListener("play", syncPlayIcon);
    v.addEventListener("pause", syncPlayIcon);
    v.addEventListener("volumechange", syncVolIcon);
    v.addEventListener("click", () => (v.paused ? attemptPlay() : v.pause()));

    v.addEventListener("loadedmetadata", () => {
      if (autoplayPref) {
        v.muted = true;
        attemptPlay();
      }

      const savedLoop = load("loop");
      if (savedLoop !== null) {
        v.loop = !!savedLoop;
      }
      updateTimeUI();
      syncPlayIcon();
      syncLoopVis();
      syncVolIcon();
      syncFSIcon();
      if (autoplayPref) {
        attemptPlay();
      }
    });

    let lastSave = 0;
    const milestones = [25, 50, 75]; // %
    const sentMilestones = new Set();

    function sendMilestone() {
      if (!Number.isFinite(v.duration) || v.duration <= 0) return;
      const pct = Math.round((v.currentTime / v.duration) * 100);
      for (const m of milestones) {
        if (pct >= m && !sentMilestones.has(m)) {
          sentMilestones.add(m);
          window.VideoPlayerAnalytics("progress", {
            id,
            src,
            progressPct: m,
          });
        }
      }
    }
    v.addEventListener("timeupdate", sendMilestone);
    v.addEventListener("timeupdate", () => {
      const now = safeNow();
      if (now - lastSave > 1000) {
        persist("time", Math.floor(v.currentTime));
        lastSave = now;
      }
      updateTimeUI();
      tickWatch();
    });
    window.addEventListener("keydown", (e) => {
      if (e.code === "Space") {
        e.preventDefault();
        v.paused ? attemptPlay() : v.pause();
      }
    });
    let wasPlaying = false;
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        wasPlaying = !v.paused;
        if (wasPlaying) v.pause();
      } else {
        if (wasPlaying) attemptPlay();
        wasPlaying = false;
      }
    });

    const emit = (name, p = {}) => {
      if (analyticsOn) console.log("[analytics]", name, p);
      if (typeof window.VideoPlayerAnalytics === "function") {
        try {
          window.VideoPlayerAnalytics(name, {
            id,
            src,
            ts: Date.now(),
            ...p,
          });
        } catch {}
      }
    };
    const seenSeconds = new Set();
    let playCount = 0,
      pauseCount = 0,
      started = false,
      completed = false;
    const tickWatch = () => {
      const sec = Math.floor(v.currentTime);
      if (Number.isFinite(sec) && !seenSeconds.has(sec)) {
        seenSeconds.add(sec);
        if (showChart) {
          drawHoverGraph(lastHoverIdx);
        }
      }
    };
    v.addEventListener("play", () => {
      playCount++;
      started = true;
      emit("play", {
        playCount,
      });
    });
    v.addEventListener("pause", () => {
      pauseCount++;
      emit("pause", {
        pauseCount,
      });
    });
    v.addEventListener("ended", () => {
      completed = true;
      emit("ended", {});
      persist("time", 0);
    });

    function drawHoverGraph(idx) {
      if (!hcCtx) return;
      const w = hcCanvas.width,
        h = hcCanvas.height;
      hcCtx.clearRect(0, 0, w, h);
      hcCtx.globalAlpha = 0.2;
      hcCtx.fillStyle = "#ffffff";
      hcCtx.fillRect(0, h - 1, w, 1);
      hcCtx.globalAlpha = 1;
      hcCtx.beginPath();
      for (let i = 0; i < METRICS.R.length; i++) {
        const x = (i / (METRICS.R.length - 1 || 1)) * w;
        const y = h - METRICS.R[i] * h * 0.9;
        if (i === 0) hcCtx.moveTo(x, y);
        else hcCtx.lineTo(x, y);
      }
      hcCtx.lineWidth = 2;
      hcCtx.strokeStyle = "#41b4d3";
      hcCtx.stroke();
      const barW = Math.max(1, w / (METRICS.P.length || 1));
      const maxP = Math.max(1, ...METRICS.P);
      hcCtx.fillStyle = "rgba(255,255,255,0.12)";
      for (let i = 0; i < METRICS.P.length; i++) {
        const px = (i / (METRICS.P.length - 1 || 1)) * w;
        const ph = (METRICS.P[i] / maxP) * h * 0.85;
        hcCtx.fillRect(px - barW / 2, h - ph, barW, ph);
      }
      const mx = (idx / (METRICS.R.length - 1 || 1)) * w;
      hcCtx.strokeStyle = "#e9eef3";
      hcCtx.lineWidth = 1;
      hcCtx.setLineDash([3, 3]);
      hcCtx.beginPath();
      hcCtx.moveTo(mx, 0);
      hcCtx.lineTo(mx, h);
      hcCtx.stroke();
      hcCtx.setLineDash([]);
    }

    function clamp(n, lo, hi) {
      return Math.min(hi, Math.max(lo, n));
    }

    let lastHoverIdx = 0;

    function positionHoverAtClientX(clientX) {
      const barRect = bar.getBoundingClientRect();
      const playerRect = playerEl.getBoundingClientRect();
      const x = clamp(clientX - barRect.left, 0, barRect.width);
      let leftWithinPlayer = barRect.left - playerRect.left + x;
      const hcWidth = 260;
      const playerWidth = playerRect.width;
      leftWithinPlayer = Math.max(
        hcWidth / 2,
        Math.min(leftWithinPlayer, playerWidth - hcWidth / 2)
      );
      hc.style.left = leftWithinPlayer + "px";
      hc.style.top = barRect.top - playerRect.top + "px";
      hc.style.display = "block";
      return {
        x,
        width: barRect.width,
      };
    }

    function showHover(e) {
      if (!Number.isFinite(v.duration) || v.duration <= 0) return;
      const pos = positionHoverAtClientX(e.clientX);
      const t = (pos.x / pos.width) * v.duration;
      const idx = clamp(Math.round(t), 0, METRICS.R.length - 1);
      lastHoverIdx = idx;

      hcTime.textContent = format(t);
      hcPoint.textContent = `${Math.round((pos.x / pos.width) * 100)}%`;
      const retentionPct = Math.round((METRICS.R[idx] || 0) * 100);
      const playsVal = METRICS.P[idx] || 0;
      hcMeta.textContent = `Retention ${retentionPct}% • Plays ${playsVal}`;
      hcCanvas.width = hcCanvas.clientWidth || 260;
      hcCanvas.height = hcCanvas.clientHeight || 90;

      drawHoverGraph(idx);
    }

    function hideHover() {
      hc.style.display = "none";
    }

    ["mousemove", "mouseenter"].forEach((evt) => {
      if (showChart) {
        bar.addEventListener(evt, showHover);
      }
    });
    bar.addEventListener("mouseleave", hideHover);
    window.addEventListener("resize", () => {
      if (hc.style.display !== "none") hideHover();
    });
    updateTimeUI();
    syncPlayIcon();
    syncLoopVis();
    syncVolIcon();
    (function () {
      try {
        let rejected = false;
        const fake = {
          play() {
            return Promise.reject(
              new DOMException("blocked", "NotSupportedError")
            );
          },
        };
        const p = fake.play();
        if (p && p.catch)
          p.catch(() => {
            rejected = true;
          });
        setTimeout(
          () => console.assert(rejected === true, "play rejection not handled"),
          0
        );
      } catch {}
    })();

    (function () {
      const v = playerEl.querySelector("video");
      const banner = document.getElementById("autoBanner");

      v.setAttribute("playsinline", "");
      v.muted = true;
      const tryPlay = () => {
        const savedTime = load("time");
        if (!(savedTime && savedTime >= 10)) {
          try {
            const p = v.play();
            if (p && p.catch) p.catch(() => {});
          } catch {}
        }
      };
      v.addEventListener("loadedmetadata", tryPlay, {
        once: true,
      });
      v.addEventListener(
        "loadedmetadata",
        () => {
          reevaluateBufferUI();
        },
        {
          once: true,
        }
      );

      setTimeout(reevaluateBufferUI, 0);
      const showBanner = () => banner && banner.removeAttribute("hidden");
      const hideBanner = () => banner && banner.setAttribute("hidden", "");
      const blur = document.getElementById("loadingBlur");

      function bufferedAheadSec() {
        try {
          if (
            !Number.isFinite(v.currentTime) ||
            !v.buffered ||
            v.buffered.length === 0
          )
            return 0;
          for (let i = 0; i < v.buffered.length; i++) {
            const start = v.buffered.start(i),
              end = v.buffered.end(i);
            if (v.currentTime >= start && v.currentTime <= end)
              return Math.max(0, end - v.currentTime);
          }
          return Math.max(
            0,
            v.buffered.end(v.buffered.length - 1) - v.currentTime
          );
        } catch {
          return 0;
        }
      }

      function isWellBuffered() {
        const ahead = bufferedAheadSec();
        const dur = Number.isFinite(v.duration) ? v.duration : 0;
        const pct = dur > 0 ? ahead / dur : 0;
        const target = Math.min(10, Math.max(3, dur * 0.05));
        return ahead >= target || v.readyState >= 3;
      }

      function showBlur() {
        if (blur) blur.classList.remove("hide");
      }

      function hideBlur() {
        if (blur) blur.classList.add("hide");
      }

      function reevaluateBufferUI() {
        if (isWellBuffered()) {
          hideBlur();
          if (v.muted) showBanner();
        } else {
          hideBanner();
          showBlur();
        }
      }
      async function goInteractive() {
        hideBanner();
        try {
          if (playerEl.requestFullscreen) playerEl.requestFullscreen();
          else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
        } catch {}
        v.muted = false;
        try {
          await v.play();
        } catch {}
      }

      banner && banner.addEventListener("click", goInteractive);
      playerEl.addEventListener(
        "click",
        (e) => {
          if (e.target === banner) return;
          if (!document.fullscreenElement && v.muted) goInteractive();
        },
        {
          once: true,
        }
      );

      v.addEventListener("play", () => {}, {
        once: true,
      });
      ["waiting", "stalled", "suspend", "emptied"].forEach((evt) => {
        v.addEventListener(evt, () => {
          showBlur();
          banner && banner.setAttribute("hidden", "");
        });
      });
      [
        "progress",
        "timeupdate",
        "canplay",
        "canplaythrough",
        "playing",
        "loadeddata",
        "loadedmetadata",
      ].forEach((evt) => {
        v.addEventListener(evt, reevaluateBufferUI);
      });

      v.addEventListener("pause", () => {
        reevaluateBufferUI();
      });

      banner &&
        banner.addEventListener("click", () => {
          banner.setAttribute("hidden", "");
        });
      document
        .querySelector('[data-action="volume"]')
        .addEventListener("click", () => {
          banner && banner.setAttribute("hidden", "");
        });
    })();

    window.addEventListener("load", () => {
      
        if (v.readyState >= 1) {
          const savedTime = load("time");
          if (
            savedTime &&
            v.duration &&
            savedTime >= 10 &&
            savedTime < v.duration - 5
          ) {
            showResume(savedTime);
          }
        }
      
    });
    v.addEventListener("pause", () => {
      if (v.currentTime > 5) {
        persist("time", Math.floor(v.currentTime));
      }
    });

    let saveInterval;
    v.addEventListener("play", () => {
      saveInterval = setInterval(() => {
        if (!v.paused && v.currentTime > 5) {
          persist("time", Math.floor(v.currentTime));
        }
      }, 30000);
    });

    v.addEventListener("pause", () => {
      if (saveInterval) {
        clearInterval(saveInterval);
        saveInterval = null;
      }
    });
  };

  init = () => {
    window.plausible =
      window.plausible ||
      function () {
        (window.plausible.q = window.plausible.q || []).push(arguments);
      };

    window.VideoPlayerAnalytics = function (evt, p = {}) {
      if (!window.plausible) return;
      const map = {
        play: "Video Play",
        pause: "Video Pause",
        ended: "Video Complete",
        progress: "Video Progress",
        fullscreen_enter: "Video FS Enter",
        fullscreen_exit: "Video FS Exit",
        mute: "Video Mute",
        unmute: "Video Unmute",
      };
      const props = {
        video_id: p.id || p.src,
        video_src: p.src,
        play_count: p.playCount,
        pause_count: p.pauseCount,
        progress_pct: p.progressPct,
        elapsed_sec: p.elapsedSec,
        loop: p.loop,
      };
      Object.keys(props).forEach(
        (k) => props[k] === undefined && delete props[k]
      );
      window.plausible(map[evt] || `Video ${evt}`, {
        props,
      });
    };

    document.querySelectorAll(".clean-video-player").forEach((el) => {
      createControls();
      defineOperation();
      analytics();
    });
  };
  init();
})();
