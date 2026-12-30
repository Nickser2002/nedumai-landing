/* ==========================================================================
   «Недумай» — Интерактив первых 2 экранов лендинга
   ========================================================================== */

(() => {
  const header = document.getElementById('site-header');
  const syncHeader = () => {
    header?.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  window.addEventListener('scroll', syncHeader, { passive: true });
  syncHeader();

  // Мягкое уведомление при переходе по пунктам шапки на превью первых 2 экранов
  const toast = document.getElementById('preview-toast');
  const toastText = document.getElementById('preview-toast-text');
  let toastTimer = 0;

  document.querySelectorAll('[data-section-preview]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      const name = link.getAttribute('data-section-preview');
      if (!toast || !toastText || !name) return;
      toastText.textContent = `Раздел «${name}» — на следующем этапе после утверждения первых 2 экранов`;
      toast.hidden = false;
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => {
        toast.hidden = true;
      }, 3200);
    });
  });

  // Интерактивный экран мини-приложения «День 1 из 7 · Остановиться»
  const dialEl = document.getElementById('miniapp-dial');
  const dotsGroup = document.getElementById('dial-dots');
  const arcPath = document.getElementById('dial-arc');
  const minutesLabel = document.getElementById('dial-minutes');
  const knobEl = document.getElementById('dial-knob');
  const segButtons = Array.from(document.querySelectorAll('.seg-btn'));
  const instructionBtn = document.getElementById('instruction-toggle');
  const instructionDrawer = document.getElementById('instruction-drawer');
  const startBtn = document.getElementById('miniapp-start-btn');
  const stopBtn = document.getElementById('miniapp-stop-btn');
  const timerOverlay = document.getElementById('miniapp-timer-overlay');
  const timerOverlayClock = document.getElementById('timer-overlay-clock');

  const CX = 107;
  const CY = 107;
  const RING_R = 80;
  const DOTS_R = 59;
  const CUSTOM_PRESETS = [35, 45, 10, 20];
  let customIdx = 0;
  let currentMinutes = 15;
  let countdownId = 0;

  function buildArcPath(deg) {
    const clamped = Math.min(359.8, Math.max(6, deg));
    const rad = (clamped * Math.PI) / 180;
    const endX = CX + RING_R * Math.sin(rad);
    const endY = CY - RING_R * Math.cos(rad);
    const largeArc = clamped > 180 ? 1 : 0;
    return `M ${CX} ${CY - RING_R} A ${RING_R} ${RING_R} 0 ${largeArc} 1 ${endX.toFixed(2)} ${endY.toFixed(2)}`;
  }

  function renderDial(minutes) {
    currentMinutes = Math.min(60, Math.max(5, minutes));
    const deg = (currentMinutes / 60) * 360;
    const rad = (deg * Math.PI) / 180;

    if (arcPath) {
      arcPath.setAttribute('d', buildArcPath(deg));
    }

    if (minutesLabel) {
      minutesLabel.textContent = String(currentMinutes);
    }

    if (dialEl) {
      dialEl.setAttribute('aria-valuenow', String(currentMinutes));
      const size = dialEl.clientWidth || 214;
      const scale = size / 214;
      const knobSize = 24;
      const knobX = (CX + RING_R * Math.sin(rad)) * scale - knobSize / 2;
      const knobY = (CY - RING_R * Math.cos(rad)) * scale - knobSize / 2;
      if (knobEl) {
        knobEl.style.left = `${knobX.toFixed(2)}px`;
        knobEl.style.top = `${knobY.toFixed(2)}px`;
      }
    }

    if (dotsGroup) {
      const svgNs = 'http://www.w3.org/2000/svg';
      const dotNodes = [];
      for (let i = 0; i < 12; i += 1) {
        const mark = i * 5;
        const a = (mark / 60) * Math.PI * 2;
        const dx = (CX + DOTS_R * Math.sin(a)).toFixed(2);
        const dy = (CY - DOTS_R * Math.cos(a)).toFixed(2);
        const isQuarter = i % 3 === 0;
        const isFilled = mark === 0 ? currentMinutes >= 5 : currentMinutes >= mark;
        const baseR = isQuarter ? 2.5 : 1.8;
        const r = isFilled ? (baseR * 1.12).toFixed(2) : String(baseR);
        const fill = isFilled ? '#657D70' : '#303A35';
        const opacity = isFilled ? '0.88' : '0.18';

        const circle = document.createElementNS(svgNs, 'circle');
        circle.setAttribute('cx', dx);
        circle.setAttribute('cy', dy);
        circle.setAttribute('r', r);
        circle.setAttribute('fill', fill);
        circle.setAttribute('fill-opacity', opacity);
        dotNodes.push(circle);
      }
      dotsGroup.replaceChildren(...dotNodes);
    }
  }

  function setActiveSegment(targetValue) {
    segButtons.forEach((btn) => {
      const val = btn.getAttribute('data-minutes');
      const isMatch =
        val === String(targetValue) ||
        (val === 'custom' && targetValue !== 15 && targetValue !== 25);
      btn.classList.toggle('is-active', isMatch);
    });
  }

  segButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-minutes');
      if (val === 'custom') {
        const nextMin = CUSTOM_PRESETS[customIdx % CUSTOM_PRESETS.length];
        customIdx += 1;
        renderDial(nextMin);
        setActiveSegment(nextMin);
        return;
      }
      const parsed = Number(val);
      if (Number.isFinite(parsed)) {
        renderDial(parsed);
        setActiveSegment(parsed);
      }
    });
  });

  // Клик по круговому циферблату — выбор шага кратно 5 мин
  dialEl?.addEventListener('click', (e) => {
    const rect = dialEl.getBoundingClientRect();
    const x = e.clientX - (rect.left + rect.width / 2);
    const y = e.clientY - (rect.top + rect.height / 2);
    let deg = (Math.atan2(x, -y) * 180) / Math.PI;
    if (deg < 0) deg += 360;
    const snapped = Math.min(60, Math.max(5, Math.round(((deg / 360) * 60) / 5) * 5));
    renderDial(snapped);
    setActiveSegment(snapped);
  });

  dialEl?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = Math.min(60, currentMinutes + 5);
      renderDial(next);
      setActiveSegment(next);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = Math.max(5, currentMinutes - 5);
      renderDial(next);
      setActiveSegment(next);
    }
  });

  instructionBtn?.addEventListener('click', () => {
    if (!instructionDrawer) return;
    const nextOpen = instructionDrawer.hidden;
    instructionDrawer.hidden = !nextOpen;
    instructionBtn.setAttribute('aria-expanded', String(nextOpen));
  });

  const formatTimer = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  startBtn?.addEventListener('click', () => {
    if (!timerOverlay || !timerOverlayClock) return;
    let remaining = currentMinutes * 60;
    timerOverlayClock.textContent = formatTimer(remaining);
    timerOverlay.hidden = false;
    window.clearInterval(countdownId);
    countdownId = window.setInterval(() => {
      remaining = Math.max(0, remaining - 1);
      timerOverlayClock.textContent = formatTimer(remaining);
    }, 1000);
  });

  stopBtn?.addEventListener('click', () => {
    window.clearInterval(countdownId);
    if (timerOverlay) timerOverlay.hidden = true;
  });

  renderDial(15);
  window.addEventListener('resize', () => renderDial(currentMinutes));
})();
