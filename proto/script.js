/* ==========================================================================
   Интерактивность прототипа «Недумай»
   - Карусель трёх телефонов (зацикленная, смена каждые 3.5 с)
   - Выплывающий слева монах при попадании блока 02 в зону видимости
   - Лёгкий 3D-наклон и выделение карточек блока 02
   ========================================================================== */

(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. Карусель трёх телефонов:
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
     2. Монах с котиком: один раз плавно выплывает слева при появлении блока 02
     ------------------------------------------------------------------------ */
  const fitSection = document.getElementById('fit');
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
     3. Карточки блока «Что из этого про тебя?»: лёгкий 3D-наклон и выбор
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
