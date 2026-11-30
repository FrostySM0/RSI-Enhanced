(() => {
  const carousel = document.querySelector('[data-feature-carousel]');
  if (!carousel) return;

  const image = carousel.querySelector('[data-carousel-image]');
  const lightbox = carousel.querySelector('[data-carousel-lightbox]');
  const lightboxImage = carousel.querySelector('[data-carousel-full-image]');
  const title = carousel.querySelector('[data-carousel-title]');
  const description = carousel.querySelector('[data-carousel-description]');
  const counter = carousel.querySelector('[data-carousel-count]');
  const announcement = carousel.querySelector('[data-carousel-announcement]');
  const selectors = [...carousel.querySelectorAll('[data-carousel-slide]')];
  const slides = selectors.map((selector) => ({
    title: selector.dataset.slideTitle || '',
    source: selector.dataset.slideSource || '',
    alt: selector.dataset.slideAlt || '',
    description: selector.dataset.slideDescription || '',
  }));
  if (!image || !title || !description || !counter || !slides.length || slides.some((slide) => !slide.title || !slide.source || !slide.alt || !slide.description)) return;
  const assetBase = carousel.dataset.carouselAssetBase ?? 'assets/';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activeIndex = 0;
  let timer = null;
  let imageLoadHandler = null;
  let hovered = false;
  let focused = false;

  const stopAutoplay = () => {
    if (timer === null) return;
    window.clearTimeout(timer);
    timer = null;
  };

  const autoplayAllowed = () => !hovered && !focused && !document.hidden && !reducedMotion.matches && !lightbox?.open;

  const scheduleAutoplay = () => {
    stopAutoplay();
    if (!autoplayAllowed()) return;
    timer = window.setTimeout(() => {
      timer = null;
      selectSlide(activeIndex + 1, false);
      scheduleAutoplay();
    }, 7000);
  };

  const selectSlide = (requestedIndex, announce) => {
    activeIndex = (requestedIndex + slides.length) % slides.length;
    const slide = slides[activeIndex];
    const imageSource = `${assetBase}${slide.source}`;
    if (image.getAttribute('src') !== imageSource) {
      if (imageLoadHandler) {
        image.removeEventListener('load', imageLoadHandler);
        image.removeEventListener('error', imageLoadHandler);
        imageLoadHandler = null;
      }
      if (!reducedMotion.matches) {
        image.classList.add('is-changing');
        imageLoadHandler = () => {
          image.classList.remove('is-changing');
          image.removeEventListener('load', imageLoadHandler);
          image.removeEventListener('error', imageLoadHandler);
          imageLoadHandler = null;
        };
        image.addEventListener('load', imageLoadHandler);
        image.addEventListener('error', imageLoadHandler);
      } else {
        image.classList.remove('is-changing');
      }
      image.setAttribute('src', imageSource);
    }
    image.setAttribute('alt', slide.alt);
    title.textContent = slide.title;
    description.textContent = slide.description;
    counter.textContent = `${String(activeIndex + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
    selectors.forEach((selector, index) => {
      selector.setAttribute('aria-label', `Show ${slides[index].title}`);
      if (index === activeIndex) selector.setAttribute('aria-current', 'true');
      else selector.removeAttribute('aria-current');
    });
    if (announce && announcement) announcement.textContent = `Slide ${activeIndex + 1} of ${slides.length}: ${slide.title}`;
  };

  carousel.addEventListener('click', (event) => {
    const control = event.target.closest?.('[data-carousel-action], [data-carousel-slide], [data-carousel-open], [data-carousel-close]');
    if (!control || !carousel.contains(control)) return;

    if (control.dataset.carouselAction === 'next') selectSlide(activeIndex + 1, true);
    else if (control.dataset.carouselAction === 'previous') selectSlide(activeIndex - 1, true);
    else if (control.dataset.carouselAction === 'open-image' && lightbox && lightboxImage && typeof lightbox.showModal === 'function') {
      stopAutoplay();
      lightboxImage.setAttribute('src', image.getAttribute('src'));
      lightboxImage.setAttribute('alt', image.getAttribute('alt'));
      lightbox.showModal();
      return;
    } else if (control.dataset.carouselAction === 'close-image' && lightbox?.open && typeof lightbox.close === 'function') {
      lightbox.close();
      return;
    }
    else if (control.dataset.carouselSlide !== undefined) selectSlide(Number(control.dataset.carouselSlide), true);
    else return;

    scheduleAutoplay();
  });
  if (lightbox) {
    lightbox.addEventListener('close', scheduleAutoplay);
    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) lightbox.close();
    });
  }

  carousel.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'touch') return;
    hovered = true;
    scheduleAutoplay();
  });
  carousel.addEventListener('pointerleave', () => {
    hovered = false;
    scheduleAutoplay();
  });
  carousel.addEventListener('focusin', () => {
    focused = true;
    scheduleAutoplay();
  });
  carousel.addEventListener('focusout', (event) => {
    if (carousel.contains(event.relatedTarget)) return;
    focused = false;
    scheduleAutoplay();
  });
  document.addEventListener('visibilitychange', scheduleAutoplay);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches && imageLoadHandler) {
      image.removeEventListener('load', imageLoadHandler);
      image.removeEventListener('error', imageLoadHandler);
      imageLoadHandler = null;
      image.classList.remove('is-changing');
    }
    scheduleAutoplay();
  });

  selectSlide(activeIndex, false);
  scheduleAutoplay();
})();
