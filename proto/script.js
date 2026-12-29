/* ==========================================================================
   Интерактивность прототипа «Недумай»
   - Умная шапка (скрытие при скролле вниз, контраст над светлым блоком, маска телефонов)
   - Карусель трёх телефонов (зацикленная, смена каждые 3.5 с)
   - Выплывающий слева монах при попадании блока 02 в зону видимости
   - Лёгкий 3D-наклон и выделение карточек блока 02
   ========================================================================== */

(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. Умная шапка и маска для телефонов первого экрана
     ------------------------------------------------------------------------ */
  const header = document.getElementById('site-header');
  const headerDesktop = header ? header.querySelector('.header-desktop') : null;
  const heroDesktop = document.querySelector('.hero-desktop');
  const heroMobile = document.querySelector('.hero-mobile');
  const fitSection = document.getElementById('fit');
  const carousel = document.getElementById('phones-carousel');

  if (header) {
    const SCROLL_THRESHOLD = 8;
    let lastScrollY = Math.max(0, window.scrollY || window.pageYOffset || 0);
    let isHeaderHidden = false;
    let rafId = 0;

    const updateHeaderAndPhones = () => {
      const currentY = Math.max(0, window.scrollY || window.pageYOffset || 0);
      const isMobile = window.innerWidth <= 767;
      const activeHero = isMobile ? heroMobile : heroDesktop;
      const headerHeight = isMobile
        ? header.offsetHeight || 62
        : (headerDesktop && headerDesktop.offsetHeight) || 79;

      // Пока пользователь на первом экране, шапка всегда видима
      const heroRect = activeHero ? activeHero.getBoundingClientRect() : null;
      const isPastHero = heroRect ? heroRect.bottom <= headerHeight : currentY > 0;

      if (!isPastHero || currentY <= 0) {
        isHeaderHidden = false;
        lastScrollY = currentY;
      } else {
        const delta = currentY - lastScrollY;
        if (delta > SCROLL_THRESHOLD) {
          isHeaderHidden = true;
          lastScrollY = currentY;
        } else if (delta < -SCROLL_THRESHOLD) {
          isHeaderHidden = false;
          lastScrollY = currentY;
        } else if (
          (isHeaderHidden && currentY > lastScrollY) ||
          (!isHeaderHidden && currentY < lastScrollY)
        ) {
          lastScrollY = currentY;
        }
      }

      header.classList.toggle('is-hidden', isHeaderHidden);

      // Над светлым блоком логотип и пункты меню становятся тёмными (#303a35);
      // переключаем чуть выше верхней границы текста (29px), чтобы при скролле через границу не было «тёмное на тёмном»
      if (isMobile || !fitSection) {
        header.classList.remove('is-over-light');
      } else {
        const fitRect = fitSection.getBoundingClientRect();
        header.classList.toggle('is-over-light', fitRect.top <= 24);
      }

      // Скрываем верхнюю часть телефонов под шапкой (79px), оставляя фон и аврору
      if (carousel) {
        if (isMobile) {
          carousel.style.removeProperty('--phones-clip-top');
        } else {
          const carouselRect = carousel.getBoundingClientRect();
          const clipBoundary = isHeaderHidden ? 0 : headerHeight;
          const clipTop = Math.max(0, clipBoundary - carouselRect.top);
          carousel.style.setProperty('--phones-clip-top', `${clipTop.toFixed(2)}px`);
        }
      }
    };

    const scheduleHeaderUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        updateHeaderAndPhones();
      });
    };

    window.addEventListener('scroll', scheduleHeaderUpdate, { passive: true });
    window.addEventListener('resize', scheduleHeaderUpdate, { passive: true });
    updateHeaderAndPhones();
  }

  /* ------------------------------------------------------------------------
     2. Карусель трёх телефонов:
        левый -> центр -> правый -> уходит и появляется слева
     ------------------------------------------------------------------------ */
  if (carousel) {
    const slides = Array.from(carousel.querySelectorAll('.phone-slide'));
    let carouselTimer = null;
    let isAnimating = false;

    const advanceCarousel = () => {
      if (isAnimating || slides.length < 3) return;
      const desktopVisible = window.innerWidth >= 768;
      if (!desktopVisible) return;

      isAnimating = true;

      const leftSlide = slides.find((el) => el.dataset.pos === 'left');
      const centerSlide = slides.find((el) => el.dataset.pos === 'center');
      const rightSlide = slides.find((el) => el.dataset.pos === 'right');

      if (!leftSlide || !centerSlide || !rightSlide) {
        isAnimating = false;
        return;
      }

      // Левый плавно выезжает в центр и становится большим
      leftSlide.dataset.pos = 'center';
      // Центральный плавно уезжает вправо и уменьшается
      centerSlide.dataset.pos = 'right';
      // Правый уходит за правый край и мягко появляется слева
      rightSlide.dataset.pos = 'leaving-right';

      window.setTimeout(() => {
        rightSlide.dataset.pos = 'entering-left';
        // Принудительный reflow для мгновенного переноса без анимации
        void rightSlide.offsetWidth;
        rightSlide.dataset.pos = 'left';

        window.setTimeout(() => {
          isAnimating = false;
        }, 620);
      }, 450);
    };

    const startCarousel = () => {
      if (prefersReducedMotion || carouselTimer) return;
      carouselTimer = window.setInterval(advanceCarousel, 3500);
    };

    const stopCarousel = () => {
      if (!carouselTimer) return;
      window.clearInterval(carouselTimer);
      carouselTimer = null;
    };

    slides.forEach((slide) => {
      slide.addEventListener('click', () => {
        if (slide.dataset.pos === 'center' || prefersReducedMotion) return;
        stopCarousel();
        advanceCarousel();
        startCarousel();
      });
    });

    carousel.addEventListener('mouseenter', stopCarousel);
    carousel.addEventListener('mouseleave', startCarousel);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopCarousel();
      } else {
        startCarousel();
      }
    });

    startCarousel();
  }

  /* ------------------------------------------------------------------------
     3. Монах с котиком: один раз плавно выплывает слева при появлении блока 02
     ------------------------------------------------------------------------ */
  const monkWrap = document.getElementById('fit-monk');
  if (monkWrap && fitSection) {
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      monkWrap.classList.add('is-visible');
    } else {
      const monkObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              monkWrap.classList.add('is-visible');
              monkObserver.disconnect();
            }
          });
        },
        { threshold: 0.16 }
      );
      monkObserver.observe(fitSection);
    }
  }

  /* ------------------------------------------------------------------------
     4. Карточки блока «Что из этого про тебя?»: лёгкий 3D-наклон и выбор
     ------------------------------------------------------------------------ */
  const cards = document.querySelectorAll('.fit-card');
  cards.forEach((card) => {
    const toggleCard = () => {
      const selected = card.classList.toggle('is-selected');
      card.setAttribute('aria-pressed', String(selected));
    };

    card.addEventListener('click', toggleCard);
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggleCard();
      }
    });

    if (!prefersReducedMotion) {
      card.addEventListener('mousemove', (event) => {
        if (window.innerWidth <= 767) return;
        const rect = card.getBoundingClientRect();
        const nx = (event.clientX - rect.left) / rect.width - 0.5;
        const ny = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.setProperty('--ry', `${(nx * 2.4).toFixed(2)}deg`);
        card.style.setProperty('--rx', `${(-ny * 2.4).toFixed(2)}deg`);
      });

      card.addEventListener('mouseleave', () => {
        card.style.removeProperty('--rx');
        card.style.removeProperty('--ry');
      });
    }
  });
})();
