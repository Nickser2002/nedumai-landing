/* ==========================================================================
   «Недумай» — Переключатель 3 концепций и интерактивный экран практики
   ========================================================================== */

(() => {
  const CAPTIONS = {
    '1': 'Редакционная тишина',
    '2': 'Вечерний фокус',
    '3': 'Предметный фокус',
  };

  const THEME_COLORS = {
    '1': '#f6f4ef',
    '2': '#0f1512',
    '3': '#f2efe7',
  };

  const tabs = Array.from(document.querySelectorAll('[data-switch-concept]'));
  const views = Array.from(document.querySelectorAll('.concept-view'));
  const captionEl = document.getElementById('switcher-caption');
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  function activateConcept(id, updateHash = true) {
    const targetId = CAPTIONS[id] ? id : '1';
    document.body.setAttribute('data-active-concept', targetId);

    if (themeMeta && THEME_COLORS[targetId]) {
      themeMeta.setAttribute('content', THEME_COLORS[targetId]);
    }

    if (captionEl) {
      captionEl.textContent = CAPTIONS[targetId];
    }

    tabs.forEach((tab) => {
      const isMatch = tab.getAttribute('data-switch-concept') === targetId;
      tab.classList.toggle('is-active', isMatch);
      tab.setAttribute('aria-selected', String(isMatch));
    });

    views.forEach((view) => {
      const isMatch = view.getAttribute('data-concept') === targetId;
      view.classList.toggle('is-active', isMatch);
      if (isMatch) {
        view.removeAttribute('hidden');
      } else {
        view.setAttribute('hidden', '');
      }
    });

    if (updateHash) {
      const nextHash = `#concept-${targetId}`;
      if (window.location.hash !== nextHash) {
        history.replaceState(null, '', nextHash);
      }
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activateConcept(tab.getAttribute('data-switch-concept'));
    });
  });

  // Поддержка прямых ссылок (?c=2 или #concept-2) для просмотра и скриншотов
  const params = new URLSearchParams(window.location.search);
  const queryConcept = params.get('c');
  const hashMatch = window.location.hash.match(/concept-([123])/);
  const initialConcept = queryConcept || (hashMatch ? hashMatch[1] : '1');
  activateConcept(initialConcept, false);

  // Отрисовка 60 засечек таймера в стиле мини-приложения
  function buildRingTicks(progress, isDarkTheme) {
    const total = 60;
    const filled = Math.round(Math.max(0, Math.min(1, progress)) * total);
    const activeStroke = isDarkTheme ? 'rgba(255,255,255,0.92)' : 'rgba(77,101,88,0.95)';
    const idleStroke = isDarkTheme ? 'rgba(255,255,255,0.2)' : 'rgba(77,101,88,0.18)';
    const lines = [];

    for (let i = 0; i < total; i += 1) {
      const angle = (i / total) * 360;
      const major = i % 5 === 0;
      const innerR = major ? 85 : 88;
      const outerR = 99;
      const rad = ((angle - 90) * Math.PI) / 180;
      const x1 = (110 + innerR * Math.cos(rad)).toFixed(2);
      const y1 = (110 + innerR * Math.sin(rad)).toFixed(2);
      const x2 = (110 + outerR * Math.cos(rad)).toFixed(2);
      const y2 = (110 + outerR * Math.sin(rad)).toFixed(2);
      const stroke = i < filled ? activeStroke : idleStroke;
      const width = major ? '2.5' : '1.6';
      lines.push(
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" />`,
      );
    }

    return lines.join('');
  }

  function formatMmSs(totalSec) {
    const m = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const s = String(totalSec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  // Единый контроллер интерактивного экрана приложения во всех 3 концепциях
  document.querySelectorAll('[data-app-phone]').forEach((phone) => {
    const ringSvg = phone.querySelector('.app-phone__ring');
    const valueEl = phone.querySelector('[data-timer-value]');
    const unitEl = phone.querySelector('[data-timer-unit]');
    const toggleBtn = phone.querySelector('[data-timer-toggle]');
    const durationBtns = Array.from(phone.querySelectorAll('[data-duration]'));
    const isAlwaysDark = phone.classList.contains('app-phone--night');

    let selectedMinutes = 15;
    let remainingSec = selectedMinutes * 60;
    let isRunning = false;
    let intervalId = null;

    const render = () => {
      const darkDial = isAlwaysDark || isRunning;
      const progress = isRunning
        ? 1 - remainingSec / (selectedMinutes * 60)
        : selectedMinutes / 30;

      if (ringSvg) {
        ringSvg.innerHTML = buildRingTicks(progress, darkDial);
      }

      if (isRunning) {
        if (valueEl) valueEl.textContent = formatMmSs(remainingSec);
        if (unitEl) unitEl.textContent = 'тишина';
        if (toggleBtn) toggleBtn.textContent = 'Пауза';
      } else {
        if (valueEl) valueEl.textContent = String(selectedMinutes);
        if (unitEl) unitEl.textContent = 'мин';
        if (toggleBtn) toggleBtn.textContent = 'Включить таймер';
      }

      phone.classList.toggle('is-running', isRunning);
    };

    const stopTimer = () => {
      isRunning = false;
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      render();
    };

    durationBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedMinutes = Number(btn.getAttribute('data-duration')) || 15;
        remainingSec = selectedMinutes * 60;
        durationBtns.forEach((b) => b.classList.toggle('is-selected', b === btn));
        stopTimer();
      });
    });

    toggleBtn?.addEventListener('click', () => {
      if (isRunning) {
        stopTimer();
        return;
      }

      isRunning = true;
      render();
      intervalId = setInterval(() => {
        remainingSec = remainingSec > 1 ? remainingSec - 1 : selectedMinutes * 60;
        render();
      }, 1000);
    });

    render();
  });
})();
