/* ==========================================================================
   Интерактивность прототипа «Недумай»
   - Карусель трёх телефонов (зацикленная, смена каждые 3.5 с)
   - Выплывающий слева монах при попадании блока 02 в зону видимости
   - Лёгкий 3D-наклон и выделение карточек блока 02
   - Модальное окно выбора мессенджера и адаптация шапки при скролле
   ========================================================================== */

(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. Липкая шапка: адаптация контраста при полном скролле на светлый блок
     ------------------------------------------------------------------------ */
  const header = document.getElementById('site-header');
  const fitSection = document.getElementById('fit');

  const updateHeaderTheme = () => {
    if (!header || !fitSection) return;
    if (window.innerWidth <= 767) {
      header.classList.remove('is-over-light');
      return;
    }
    const rect = fitSection.getBoundingClientRect();
    header.classList.toggle('is-over-light', rect.top <= 48);
  };

  window.addEventListener('scroll', updateHeaderTheme, { passive: true });
  window.addEventListener('resize', updateHeaderTheme);
  updateHeaderTheme();

  /* ------------------------------------------------------------------------
     2. Карусель трёх телефонов:
        левый -> центр -> правый -> уходит и появляется слева
     ------------------------------------------------------------------------ */
  const carousel = document.getElementById('phones-carousel');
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
        }, 550);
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

  /* ------------------------------------------------------------------------
     5. Модальное окно выбора мессенджера и подсказка для разделов навигации
     ------------------------------------------------------------------------ */
  const modal = document.getElementById('messenger-modal');
  const openModalBtns = document.querySelectorAll('[data-open-messenger-modal]');
  const closeModalBtns = document.querySelectorAll('[data-close-modal]');
  let lastFocusedEl = null;

  const openModal = () => {
    if (!modal) return;
    lastFocusedEl = document.activeElement;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    const closeBtn = modal.querySelector('.modal-close');
    if (closeBtn instanceof HTMLElement) {
      closeBtn.focus();
    }
  };

  const closeModal = () => {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (lastFocusedEl instanceof HTMLElement) {
      lastFocusedEl.focus();
    }
  };

  openModalBtns.forEach((btn) => {
    btn.addEventListener('click', openModal);
  });

  closeModalBtns.forEach((btn) => {
    btn.addEventListener('click', closeModal);
  });

  if (modal) {
    modal.addEventListener('click', (event) => {
      if (event.target === modal) {
        closeModal();
      }
    });
  }

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeModal();
    }
  });

  const toast = document.getElementById('proto-toast');
  let toastTimer = null;

  document.querySelectorAll('[data-proto-section]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      if (!toast) return;
      const sectionName = link.getAttribute('data-proto-section') || '';
      toast.textContent = `Раздел «${sectionName}» не входит в прототип двух первых экранов`;
      toast.setAttribute('aria-hidden', 'false');
      toast.classList.add('is-visible');
      if (toastTimer) window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => {
        toast.classList.remove('is-visible');
        toast.setAttribute('aria-hidden', 'true');
      }, 2800);
    });
  });
})();
