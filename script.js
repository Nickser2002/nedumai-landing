/* ==========================================================================
   «Недумай» — Интерактивная логика прототипа лендинга
   ========================================================================== */

(() => {
  // 1. Стеклянная шапка при скролле + подсветка активного раздела
  const header = document.getElementById('site-header');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const sections = navLinks
    .map((link) => {
      const id = link.getAttribute('href')?.slice(1);
      const el = id ? document.getElementById(id) : null;
      return el ? { link, el } : null;
    })
    .filter(Boolean);

  const onScroll = () => {
    if (header) {
      header.classList.toggle('is-scrolled', window.scrollY > 12);
    }
    const probeY = window.scrollY + 180;
    let activeItem = null;
    for (const item of sections) {
      if (item.el.offsetTop <= probeY) {
        activeItem = item;
      }
    }
    for (const item of sections) {
      item.link.classList.toggle('is-active', item === activeItem);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 2. Мобильное меню-шторка
  const burgerBtn = document.getElementById('burger-btn');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const burgerPath = document.getElementById('burger-icon-path');

  const setDrawer = (open) => {
    if (!burgerBtn || !mobileDrawer) return;
    mobileDrawer.classList.toggle('is-open', open);
    mobileDrawer.setAttribute('aria-hidden', String(!open));
    burgerBtn.setAttribute('aria-expanded', String(open));
    if (burgerPath) {
      burgerPath.setAttribute(
        'd',
        open ? 'M6 6L18 18M18 6L6 18' : 'M4 7H20M4 12H20M4 17H20',
      );
    }
  };

  burgerBtn?.addEventListener('click', () => {
    const isOpen = mobileDrawer?.classList.contains('is-open');
    setDrawer(!isOpen);
  });

  document.querySelectorAll('[data-close-drawer]').forEach((el) => {
    el.addEventListener('click', () => setDrawer(false));
  });

  // 3. Отрисовка 60 засечек таймера (в Hero и в карточке Шага 2) + живой отсчёт в Hero
  function buildTicksMarkup(progress, paused = false) {
    const total = 60;
    const filledCount = Math.round(Math.max(0, Math.min(1, progress)) * total);
    const parts = [];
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
      const active = i < filledCount;
      const stroke = active
        ? paused
          ? 'rgba(255,255,255,0.65)'
          : 'rgba(255,255,255,0.95)'
        : 'rgba(255,255,255,0.22)';
      const width = major ? '2.4' : '1.6';
      parts.push(
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" />`,
      );
    }
    return parts.join('');
  }

  const heroRingSvg = document.getElementById('hero-ring-svg');
  const heroClock = document.getElementById('hero-clock');
  const heroPauseBtn = document.getElementById('hero-pause-btn');
  const heroPauseIcon = document.getElementById('hero-pause-icon');
  const heroPhone = document.getElementById('hero-phone');

  document.querySelectorAll('.mini-timer-ring').forEach((svg) => {
    svg.innerHTML = buildTicksMarkup(0.5);
  });

  let elapsedSec = 7 * 60 + 32; // 07:32
  const goalSec = 15 * 60;
  let heroPaused = false;

  const formatClock = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const renderHeroTimer = () => {
    if (heroRingSvg) {
      heroRingSvg.innerHTML = buildTicksMarkup(elapsedSec / goalSec, heroPaused);
    }
    if (heroClock) {
      heroClock.textContent = heroPaused
        ? `${formatClock(elapsedSec)}, на паузе`
        : `${formatClock(elapsedSec)}, цель 15 мин`;
    }
  };

  renderHeroTimer();

  setInterval(() => {
    if (heroPaused) return;
    elapsedSec = elapsedSec + 1 >= goalSec ? 7 * 60 + 15 : elapsedSec + 1;
    renderHeroTimer();
  }, 1000);

  heroPauseBtn?.addEventListener('click', () => {
    heroPaused = !heroPaused;
    heroPhone?.classList.toggle('is-paused', heroPaused);
    if (heroPauseIcon) {
      heroPauseIcon.innerHTML = heroPaused
        ? '<path d="M8.5 6.2L17.8 12L8.5 17.8V6.2Z" fill="currentColor" />'
        : '<rect x="7" y="5.5" width="3.2" height="13" rx="1.6" fill="currentColor" /><rect x="13.8" y="5.5" width="3.2" height="13" rx="1.6" fill="currentColor" />';
    }
    renderHeroTimer();
  });

  // 4. Интерактивный слайдер отзывов (кнопки, точки, перетаскивание мышью и свайп)
  const viewport = document.getElementById('reviews-viewport');
  const track = document.getElementById('reviews-track');
  const prevBtn = document.getElementById('reviews-prev');
  const nextBtn = document.getElementById('reviews-next');
  const dotsWrap = document.getElementById('reviews-dots');

  if (viewport && track) {
    const cards = Array.from(track.querySelectorAll('.review-card'));

    const getStepWidth = () => {
      if (cards.length < 2) return 384;
      return cards[1].offsetLeft - cards[0].offsetLeft;
    };

    const getPageCount = () => {
      const step = getStepWidth();
      const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
      return Math.max(1, Math.round(maxScroll / step) + 1);
    };

    let dots = [];
    const rebuildDots = () => {
      if (!dotsWrap) return;
      const count = getPageCount();
      dotsWrap.innerHTML = '';
      dots = [];
      for (let i = 0; i < count; i += 1) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'slider-dot';
        dot.setAttribute('aria-label', `Слайд ${i + 1}`);
        dot.addEventListener('click', () => {
          viewport.scrollTo({ left: i * getStepWidth(), behavior: 'smooth' });
        });
        dotsWrap.appendChild(dot);
        dots.push(dot);
      }
      syncSliderState();
    };

    const syncSliderState = () => {
      const step = getStepWidth();
      const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
      const current = viewport.scrollLeft;
      if (prevBtn) prevBtn.disabled = current <= 8;
      if (nextBtn) nextBtn.disabled = current >= maxScroll - 8;

      const idx = Math.min(dots.length - 1, Math.max(0, Math.round(current / step)));
      dots.forEach((d, i) => d.classList.toggle('is-active', i === idx));
    };

    prevBtn?.addEventListener('click', () => {
      viewport.scrollBy({ left: -getStepWidth(), behavior: 'smooth' });
    });

    nextBtn?.addEventListener('click', () => {
      viewport.scrollBy({ left: getStepWidth(), behavior: 'smooth' });
    });

    viewport.addEventListener('scroll', syncSliderState, { passive: true });
    window.addEventListener('resize', rebuildDots);
    rebuildDots();
  }

  // 5. Аккордеон Частых вопросов (+ вращается в ×)
  const faqItems = Array.from(document.querySelectorAll('.faq-item'));
  faqItems.forEach((item) => {
    const trigger = item.querySelector('.faq-trigger');
    trigger?.addEventListener('click', () => {
      const willOpen = !item.classList.contains('is-open');
      // Закрываем остальные для аккуратности или позволяем переключать плавно
      faqItems.forEach((other) => {
        if (other !== item) {
          other.classList.remove('is-open');
          other.querySelector('.faq-trigger')?.setAttribute('aria-expanded', 'false');
        }
      });
      item.classList.toggle('is-open', willOpen);
      trigger.setAttribute('aria-expanded', String(willOpen));
    });
  });

  // 6. Модальные окна («Попробовать бесплатно» + Документы из подвала)
  const messengerModal = document.getElementById('messenger-modal');
  const docModal = document.getElementById('doc-modal');
  const docTitle = document.getElementById('doc-modal-title');
  const docBody = document.getElementById('doc-modal-body');

  const DOCS = {
    privacy: {
      title: 'Политика конфиденциальности',
      paragraphs: [
        'Мы храним твоё имя и идентификатор в мессенджере, тексты отчётов и временные видео практик, чтобы ведущий мог давать личную обратную связь.',
        'Видео хранится временно (до 14 суток с момента загрузки), после чего автоматически удаляется с сервера. Тексты отчётов хранятся, пока ты пользуешься приложением или пока не попросишь удалить данные.',
        'Добровольные взносы проходят по внешней ссылке — платёжные данные внутри приложения не собираются.',
      ],
    },
    personal: {
      title: 'Обработка персональных данных',
      paragraphs: [
        'Запуская мини-приложение в MAX или Telegram, участник даёт согласие на обработку базовых данных профиля мессенджера (имя, ID, аватар) исключительно для учёта личного прогресса, рейтинга и обратной связи от ведущего.',
        'По запросу участника профиль и история отчётов полностью обезличиваются или удаляются в соответствии с 152-ФЗ.',
      ],
    },
    terms: {
      title: 'Соглашения участников',
      paragraphs: [
        '1. Практикуем каждый день минимум от 5 минут в полной тишине — без музыки, подкастов и голоса диктора.',
        '2. После практики оставляем короткий честный отчёт о своём состоянии и по желанию прикрепляем таймлапс для разбора.',
        '3. Относимся бережно к себе и другим участникам в общем чате.',
      ],
    },
    rules: {
      title: 'Правила практики и чата',
      paragraphs: [
        'Вся практика, таймер, серия дней и отчёты ведутся внутри мини-приложения «Недумай» — дублировать минуты вручную в чат не нужно.',
        'В общем чате можно делиться живыми наблюдениями, задавать вопросы Алексею и поддерживать других участников.',
      ],
    },
    support: {
      title: 'Добровольная поддержка проекта',
      paragraphs: [
        '«Недумай» — открытый проект без платных курсов и подписок. Он живёт и развивается за счёт основателя и добровольной поддержки участников: все взносы идут на серверы, разработку и развитие приложения.',
        'Ссылка на добровольный донат доступна прямо внутри мини-приложения в MAX и Telegram.',
      ],
    },
  };

  const openModal = (modal) => {
    if (!modal) return;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  };

  const closeAllModals = () => {
    [messengerModal, docModal].forEach((m) => {
      if (!m) return;
      m.classList.remove('is-open');
      m.setAttribute('aria-hidden', 'true');
    });
  };

  document.querySelectorAll('[data-open-messenger-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setDrawer(false);
      openModal(messengerModal);
    });
  });

  document.querySelectorAll('[data-open-doc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-open-doc');
      const doc = key ? DOCS[key] : null;
      if (!doc || !docTitle || !docBody) return;
      docTitle.textContent = doc.title;
      docBody.innerHTML = doc.paragraphs.map((p) => `<p>${p}</p>`).join('');
      openModal(docModal);
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeAllModals);
  });

  [messengerModal, docModal].forEach((modal) => {
    modal?.addEventListener('click', (e) => {
      if (e.target === modal) closeAllModals();
    });
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllModals();
      setDrawer(false);
    }
  });
})();
