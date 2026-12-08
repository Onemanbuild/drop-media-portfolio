(() => {
  const resetTopInstant = () => {
    if (!window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  };
  if (!window.location.hash && 'scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  resetTopInstant();
  window.addEventListener('load', resetTopInstant, { once: true });

  const showreel = document.getElementById('showreel');
  const showreelVideo = document.getElementById('showreel-video');
  const showreelSound = document.getElementById('showreel-sound');
  const srProgressFill = document.getElementById('showreel-progress-fill');
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn[data-filter]'));
  const groups = Array.from(document.querySelectorAll('[data-group]'));

  const videoCards = Array.from(document.querySelectorAll('.card[data-video]'));
  const photoCards = Array.from(document.querySelectorAll('.card--photo[data-slides]'));
  const allCards = Array.from(document.querySelectorAll('.card[data-video], .card--photo[data-slides]'));

  const modal = document.getElementById('video-modal');
  const modalStage = document.getElementById('modal-stage');
  const modalVideo = document.getElementById('modal-video');
  const modalImage = document.getElementById('modal-image');
  const modalTitle = document.getElementById('modal-title');
  const modalTag = document.getElementById('modal-tag');
  const modalCounter = document.getElementById('modal-counter');
  const modalClose = document.getElementById('modal-close');
  const modalPrev = document.getElementById('modal-prev');
  const modalNext = document.getElementById('modal-next');

  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const SLIDE_INTERVAL_MS = 2600;
  const MODAL_SLIDE_INTERVAL_MS = 3200;

  let activeVideoCards = videoCards;
  let activeVideoIndex = 0;
  let modalMode = 'video';
  let activeSlides = [];
  let activeSlideIndex = 0;
  let modalSlideTimer = null;
  let lastTrigger = null;

  /* ---- Image Preload Cache ---- */
  const preloaded = new Set();
  const preloadImage = (url) => {
    if (!url) return Promise.resolve();
    if (preloaded.has(url)) return Promise.resolve();
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        preloaded.add(url);
        resolve();
      };
      img.onerror = resolve;
      img.src = url;
    });
  };

  /* ---- Smart Single-Active Video Preview Engine ---- */
  let previewCard = null;
  let previewVideo = null;
  let previewTimer = null;
  let showreelInView = true;

  const ensureCardChrome = (card) => {
    const thumb = card.querySelector('.card__thumb');
    if (!thumb) return null;
    if (!thumb.querySelector('.card__live')) {
      const live = document.createElement('span');
      live.className = 'card__live';
      live.setAttribute('aria-hidden', 'true');
      live.innerHTML = '<span class="card__live-dot"></span><span>ກົດເພື່ອເປີດສຽງ</span>';
      thumb.appendChild(live);
    }
    let fill = thumb.querySelector('.card__progress-fill');
    if (!fill) {
      const bar = document.createElement('span');
      bar.className = 'card__progress';
      bar.setAttribute('aria-hidden', 'true');
      fill = document.createElement('span');
      fill.className = 'card__progress-fill';
      bar.appendChild(fill);
      thumb.appendChild(bar);
    }
    return { thumb, fill };
  };

  const stopCardPreview = () => {
    if (previewTimer) {
      clearTimeout(previewTimer);
      previewTimer = null;
    }
    if (previewVideo) {
      previewVideo.pause();
      previewVideo.removeAttribute('src');
      previewVideo.load();
      previewVideo.remove();
      previewVideo = null;
    }
    if (previewCard) {
      previewCard.classList.remove('is-previewing');
      const fill = previewCard.querySelector('.card__progress-fill');
      if (fill) fill.style.width = '0%';
      previewCard = null;
    }
  };

  const startCardPreview = (card) => {
    if (!card || !modal.hidden) return;
    const group = card.closest('[data-group]');
    if (group && group.hidden) return;
    if (previewCard === card && previewVideo) return;

    stopCardPreview();

    const chrome = ensureCardChrome(card);
    if (!chrome) return;

    const v = document.createElement('video');
    v.className = 'card__video';
    v.src = card.dataset.video || '';
    v.muted = true;
    v.defaultMuted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.setAttribute('aria-hidden', 'true');

    v.addEventListener('playing', () => {
      if (previewVideo === v) {
        card.classList.add('is-previewing');
      }
    });

    v.addEventListener('timeupdate', () => {
      if (previewVideo === v && v.duration && Number.isFinite(v.duration)) {
        const pct = Math.min(100, (v.currentTime / v.duration) * 100);
        chrome.fill.style.width = `${pct.toFixed(1)}%`;
      }
    });

    previewCard = card;
    previewVideo = v;
    chrome.thumb.appendChild(v);
    v.play().catch(() => {});
  };

  const pauseShowreel = () => {
    if (!showreelVideo) return;
    if (!showreelVideo.paused) showreelVideo.pause();
    showreelVideo.muted = true;
    showreelVideo.defaultMuted = true;
    showreelVideo.controls = false;
    if (showreel) showreel.classList.remove('is-unmuted');
  };

  const resumeShowreelMuted = () => {
    if (!showreelVideo || reduceMotion || !modal.hidden || document.hidden || !showreelInView) return;
    showreelVideo.muted = true;
    showreelVideo.defaultMuted = true;
    showreelVideo.controls = false;
    if (showreel) showreel.classList.remove('is-unmuted');
    showreelVideo.play().catch(() => {});
  };

  /* ---- Zero-Click Auto-Sliding Photo Carousel Cards ---- */
  const visiblePhotoCards = new Set();

  const updatePhotoBars = (card, activeIdx, animateBar) => {
    const bars = card._bars;
    if (!bars || !bars.length) return;
    bars.forEach((bar, i) => {
      bar.classList.remove('is-done', 'is-active');
      const fill = bar.firstElementChild;
      if (i < activeIdx) {
        bar.classList.add('is-done');
      } else if (i === activeIdx && animateBar) {
        if (fill) {
          fill.style.transition = 'none';
          fill.style.width = '0%';
          void fill.offsetWidth;
          fill.style.transition = '';
          fill.style.width = '';
        }
        bar.classList.add('is-active');
      }
    });
  };

  const setPhotoCardSlide = async (card, nextIdx, animate = true) => {
    const slides = card._slides;
    if (!slides || !slides.length || card._isTransitioning) return;
    const targetIdx = ((nextIdx % slides.length) + slides.length) % slides.length;
    const targetUrl = slides[targetIdx];

    await preloadImage(targetUrl);
    if (!visiblePhotoCards.has(card) && animate) return;

    const layers = card._layers;
    if (!layers || layers.length < 2) return;
    const outgoing = layers.find((el) => el.classList.contains('is-current')) || layers[0];
    const incoming = layers.find((el) => el !== outgoing) || layers[1];

    card._slideIndex = targetIdx;
    if (card._counter) {
      card._counter.textContent = `${targetIdx + 1} / ${slides.length}`;
    }
    updatePhotoBars(card, targetIdx, !reduceMotion);

    if (targetUrl !== incoming.getAttribute('src')) {
      incoming.src = targetUrl;
    }

    if (!animate || reduceMotion) {
      outgoing.classList.remove('is-current');
      outgoing.style.opacity = '0';
      incoming.style.transition = 'none';
      incoming.style.transform = 'translate3d(0, 0, 0)';
      incoming.style.opacity = '1';
      incoming.style.zIndex = '2';
      incoming.classList.add('is-current');
    } else {
      card._isTransitioning = true;
      incoming.style.transition = 'none';
      incoming.style.transform = 'translate3d(100%, 0, 0)';
      incoming.style.opacity = '1';
      incoming.style.zIndex = '3';
      void incoming.offsetWidth;

      outgoing.style.zIndex = '2';
      outgoing.style.transition = 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)';
      outgoing.style.transform = 'translate3d(-24%, 0, 0)';
      outgoing.style.opacity = '1';

      incoming.style.transition = 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)';
      incoming.style.transform = 'translate3d(0, 0, 0)';
      incoming.style.opacity = '1';

      outgoing.classList.remove('is-current');
      incoming.classList.add('is-current');

      setTimeout(() => {
        if (!outgoing.classList.contains('is-current')) {
          outgoing.style.transition = 'none';
          outgoing.style.opacity = '0';
          outgoing.style.transform = 'translate3d(0, 0, 0)';
          outgoing.style.zIndex = '1';
        }
        incoming.style.zIndex = '2';
        card._isTransitioning = false;
      }, 540);
    }

    // Quietly preload next slide in sequence
    const afterUrl = slides[(targetIdx + 1) % slides.length];
    preloadImage(afterUrl);
  };

  const stopPhotoCardAuto = (card) => {
    if (card._slideTimer) {
      clearTimeout(card._slideTimer);
      card._slideTimer = null;
    }
  };

  const schedulePhotoCardAuto = (card, delayMs = SLIDE_INTERVAL_MS) => {
    stopPhotoCardAuto(card);
    if (reduceMotion || document.hidden || !modal.hidden) return;
    const group = card.closest('[data-group]');
    if (group && group.hidden) return;
    if (!visiblePhotoCards.has(card)) return;
    if (!card._slides || card._slides.length < 2) return;

    card._slideTimer = setTimeout(async () => {
      if (!visiblePhotoCards.has(card) || document.hidden || !modal.hidden) return;
      const g = card.closest('[data-group]');
      if (g && g.hidden) return;
      await setPhotoCardSlide(card, card._slideIndex + 1, true);
      schedulePhotoCardAuto(card, SLIDE_INTERVAL_MS);
    }, delayMs);
  };

  const pauseAllPhotoAuto = () => {
    photoCards.forEach((card) => stopPhotoCardAuto(card));
  };

  const resumeVisiblePhotoAuto = () => {
    if (reduceMotion || document.hidden || !modal.hidden) return;
    photoCards.forEach((card, idx) => {
      const group = card.closest('[data-group]');
      if (visiblePhotoCards.has(card) && (!group || !group.hidden)) {
        updatePhotoBars(card, card._slideIndex, true);
        schedulePhotoCardAuto(card, 1900 + (idx % 4) * 520);
      }
    });
  };

  photoCards.forEach((card, idx) => {
    const slides = (card.dataset.slides || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!slides.length) return;

    card._slides = slides;
    card._slideIndex = 0;
    card.style.setProperty('--slide-interval', `${SLIDE_INTERVAL_MS}ms`);

    const thumb = card.querySelector('.card__thumb');
    if (!thumb) return;

    const layers = Array.from(thumb.querySelectorAll('img.card__slide'));
    if (layers.length === 1) {
      const second = document.createElement('img');
      second.className = 'card__slide';
      second.alt = '';
      second.setAttribute('aria-hidden', 'true');
      second.loading = 'eager';
      thumb.insertBefore(second, layers[0].nextSibling);
      layers.push(second);
    }
    card._layers = layers;
    card._counter = thumb.querySelector('.card__duration');

    if (card._counter) {
      card._counter.textContent = `1 / ${slides.length}`;
    }

    // Add top hairline progress segments
    let barsWrap = thumb.querySelector('.card__bars');
    if (!barsWrap) {
      barsWrap = document.createElement('span');
      barsWrap.className = 'card__bars';
      barsWrap.setAttribute('aria-hidden', 'true');
      slides.forEach(() => {
        const b = document.createElement('span');
        b.className = 'card__bar';
        const f = document.createElement('span');
        f.className = 'card__bar-fill';
        b.appendChild(f);
        barsWrap.appendChild(b);
      });
      thumb.appendChild(barsWrap);
    }
    card._bars = Array.from(barsWrap.querySelectorAll('.card__bar'));
    updatePhotoBars(card, 0, false);

    // Preload slide 2 right away when idle/observer triggers
    card._staggerDelay = 1750 + (idx % 4) * 520;
  });

  if (photoCards.length && 'IntersectionObserver' in window) {
    const photoPreloadIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.target._slides) {
            entry.target._slides.slice(0, 3).forEach(preloadImage);
            photoPreloadIO.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '320px 0px' }
    );

    const photoActiveIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const card = entry.target;
          if (entry.isIntersecting) {
            visiblePhotoCards.add(card);
            if (!reduceMotion && modal.hidden && !document.hidden) {
              updatePhotoBars(card, card._slideIndex, true);
              schedulePhotoCardAuto(card, card._staggerDelay || SLIDE_INTERVAL_MS);
            }
          } else {
            visiblePhotoCards.delete(card);
            stopPhotoCardAuto(card);
            updatePhotoBars(card, card._slideIndex, false);
          }
        });
      },
      { threshold: 0.2 }
    );

    photoCards.forEach((card) => {
      photoPreloadIO.observe(card);
      photoActiveIO.observe(card);
    });
  } else if (photoCards.length) {
    photoCards.forEach((card) => {
      visiblePhotoCards.add(card);
      schedulePhotoCardAuto(card, card._staggerDelay || SLIDE_INTERVAL_MS);
    });
  }

  /* ---- Hero Showreel Smart Auto-Unmute & Mute/Pause on Scroll ---- */
  if (showreel && showreelVideo) {
    let soundUnlocked = false;
    let hasLeftHero = false;

    const removeUnlockListeners = () => {
      document.removeEventListener('pointerdown', onFirstInteraction, true);
      document.removeEventListener('click', onFirstInteraction, true);
      document.removeEventListener('touchend', onFirstInteraction, true);
      document.removeEventListener('keydown', onFirstInteraction, true);
    };

    const unmuteShowreel = () => {
      stopCardPreview();
      showreelVideo.muted = false;
      showreelVideo.defaultMuted = false;
      showreelVideo.controls = true;
      showreel.classList.add('is-unmuted');
      const p = showreelVideo.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          soundUnlocked = true;
          removeUnlockListeners();
        }).catch(() => {});
      } else {
        soundUnlocked = true;
        removeUnlockListeners();
      }
    };

    showreelVideo.addEventListener('timeupdate', () => {
      if (srProgressFill && showreelVideo.duration && Number.isFinite(showreelVideo.duration)) {
        const pct = Math.min(100, (showreelVideo.currentTime / showreelVideo.duration) * 100);
        srProgressFill.style.width = `${pct.toFixed(1)}%`;
      }
    });

    if (showreelSound) {
      showreelSound.addEventListener('click', (e) => {
        e.stopPropagation();
        unmuteShowreel();
      });
    }

    showreelVideo.addEventListener('click', () => {
      if (showreelVideo.muted && !showreel.classList.contains('is-unmuted')) {
        unmuteShowreel();
      }
    });

    function onFirstInteraction(e) {
      if (soundUnlocked || !showreelInView || !modal.hidden || reduceMotion) return;
      if (e.target && e.target.closest && e.target.closest('.card, #video-modal, a')) return;
      unmuteShowreel();
    }

    if (!reduceMotion) {
      // Try unmuted autoplay first; if blocked by browser policy, fall back seamlessly to muted autoplay
      showreelVideo.muted = false;
      showreelVideo.defaultMuted = false;
      showreelVideo.play().then(() => {
        soundUnlocked = true;
        showreelVideo.controls = true;
        showreel.classList.add('is-unmuted');
      }).catch(() => {
        showreelVideo.muted = true;
        showreelVideo.defaultMuted = true;
        showreelVideo.controls = false;
        showreel.classList.remove('is-unmuted');
        showreelVideo.play().catch(() => {});
        document.addEventListener('pointerdown', onFirstInteraction, true);
        document.addEventListener('click', onFirstInteraction, true);
        document.addEventListener('touchend', onFirstInteraction, true);
        document.addEventListener('keydown', onFirstInteraction, true);
      });
    } else {
      showreelVideo.pause();
    }

    if ('IntersectionObserver' in window) {
      const srIO = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            showreelInView = entry.isIntersecting && entry.intersectionRatio >= 0.25;
            if (!showreelInView) {
              hasLeftHero = true;
              pauseShowreel();
            } else if (hasLeftHero) {
              resumeShowreelMuted();
            }
          });
        },
        { threshold: [0, 0.25, 0.6] }
      );
      srIO.observe(showreel);
    }
  }

  /* ---- Video Card Hover (Desktop) & Scroll-in-View Preview (Mobile/Touch) ---- */
  if (canHover) {
    videoCards.forEach((card) => {
      card.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch') return;
        if (previewTimer) clearTimeout(previewTimer);
        previewTimer = setTimeout(() => startCardPreview(card), 85);
      });
      card.addEventListener('pointerleave', () => {
        if (previewTimer) {
          clearTimeout(previewTimer);
          previewTimer = null;
        }
        if (previewCard === card) stopCardPreview();
      });
      card.addEventListener('focusin', () => {
        if (previewTimer) clearTimeout(previewTimer);
        previewTimer = setTimeout(() => startCardPreview(card), 120);
      });
      card.addEventListener('focusout', () => {
        if (previewCard === card) stopCardPreview();
      });
    });
  } else if (!reduceMotion && 'IntersectionObserver' in window) {
    const inView = new Set();
    let scrollTimer = null;

    const pickCenterCard = () => {
      if (!modal.hidden || document.hidden) return;
      const srFull = showreel && showreel.querySelector('video.showreel__video');
      if (srFull && !srFull.paused) return;

      const targetY = window.innerHeight * 0.45;
      let bestCard = null;
      let bestDist = Infinity;

      inView.forEach((card) => {
        const group = card.closest('[data-group]');
        if (group && group.hidden) return;
        const rect = card.getBoundingClientRect();
        if (rect.bottom < window.innerHeight * 0.2 || rect.top > window.innerHeight * 0.78) return;
        const center = rect.top + rect.height / 2;
        const dist = Math.abs(center - targetY);
        if (dist < bestDist) {
          bestDist = dist;
          bestCard = card;
        }
      });

      if (bestCard) {
        startCardPreview(bestCard);
      } else {
        stopCardPreview();
      }
    };

    const schedulePick = () => {
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(pickCenterCard, 180);
    };

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            inView.add(entry.target);
          } else {
            inView.delete(entry.target);
            if (previewCard === entry.target) stopCardPreview();
          }
        });
        schedulePick();
      },
      { threshold: [0.35, 0.65] }
    );

    videoCards.forEach((card) => io.observe(card));
    window.addEventListener('scroll', schedulePick, { passive: true });
  }

  /* ---- Filter Tabs ---- */
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      stopCardPreview();
      const target = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      groups.forEach((group) => {
        group.hidden = target !== 'all' && group.dataset.group !== target;
      });

      if (target === 'all' || target === 'photo') {
        resumeVisiblePhotoAuto();
      } else {
        pauseAllPhotoAuto();
      }
    });
  });

  /* ---- Unified Lightbox Modal (Video + Multi-Slide Photo Carousel) ---- */
  const stopModalSlideTimer = () => {
    if (modalSlideTimer) {
      clearTimeout(modalSlideTimer);
      modalSlideTimer = null;
    }
  };

  const scheduleModalSlideAuto = () => {
    stopModalSlideTimer();
    if (modal.hidden || modalMode !== 'photo' || reduceMotion || activeSlides.length < 2) return;
    modalSlideTimer = setTimeout(() => {
      if (!modal.hidden && modalMode === 'photo') {
        showModalSlide(activeSlideIndex + 1, true);
      }
    }, MODAL_SLIDE_INTERVAL_MS);
  };

  const showModalSlide = (index, continueAuto = false) => {
    if (!activeSlides.length) return;
    activeSlideIndex = ((index % activeSlides.length) + activeSlides.length) % activeSlides.length;
    const url = activeSlides[activeSlideIndex];
    if (modalImage) {
      modalImage.src = url;
      modalImage.alt = `${modalTitle.textContent || 'Drop Media'} — ຮູບທີ ${activeSlideIndex + 1}`;
    }
    modalCounter.textContent = `${activeSlideIndex + 1} / ${activeSlides.length}`;
    preloadImage(activeSlides[(activeSlideIndex + 1) % activeSlides.length]);
    if (continueAuto) {
      scheduleModalSlideAuto();
    } else {
      stopModalSlideTimer();
    }
  };

  const getVisibleVideoCards = () =>
    videoCards.filter((card) => {
      const group = card.closest('[data-group]');
      return !group || !group.hidden;
    });

  const loadModalVideo = (index) => {
    if (!activeVideoCards.length) return;
    activeVideoIndex = (index + activeVideoCards.length) % activeVideoCards.length;
    const card = activeVideoCards[activeVideoIndex];

    modalMode = 'video';
    stopModalSlideTimer();
    if (modalImage) {
      modalImage.hidden = true;
      modalImage.removeAttribute('src');
    }
    modalVideo.hidden = false;

    modalStage.dataset.aspect = card.dataset.aspect || '16:9';
    modalTitle.textContent = card.dataset.title || '';
    modalTag.textContent = card.dataset.tag || '';
    modalCounter.textContent = `${activeVideoIndex + 1} / ${activeVideoCards.length}`;
    modalPrev.setAttribute('aria-label', 'ຄລິບກ່ອນໜ້າ');
    modalNext.setAttribute('aria-label', 'ຄລິບຕໍ່ໄປ');

    modalVideo.pause();
    modalVideo.poster = card.dataset.poster || '';
    modalVideo.src = card.dataset.video || '';
    modalVideo.load();
    modalVideo.play().catch(() => {});
  };

  const openModal = (card) => {
    stopCardPreview();
    pauseShowreel();
    pauseAllPhotoAuto();
    lastTrigger = card;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';

    if (card._slides && card._slides.length) {
      modalMode = 'photo';
      activeSlides = card._slides;
      modalVideo.pause();
      modalVideo.removeAttribute('src');
      modalVideo.removeAttribute('poster');
      modalVideo.load();
      modalVideo.hidden = true;

      if (modalImage) modalImage.hidden = false;
      modalStage.dataset.aspect = card.dataset.aspect || '4:5';
      modalTitle.textContent = card.dataset.title || '';
      modalTag.textContent = card.dataset.tag || 'ໂພສຮູບ & ສະໄລ້ · 4:5';
      modalPrev.setAttribute('aria-label', 'ຮູບກ່ອນໜ້າ');
      modalNext.setAttribute('aria-label', 'ຮູບຕໍ່ໄປ');

      showModalSlide(card._slideIndex || 0, true);
    } else {
      activeVideoCards = getVisibleVideoCards();
      const idx = activeVideoCards.indexOf(card);
      loadModalVideo(idx >= 0 ? idx : 0);
    }
    modalClose.focus();
  };

  const closeModal = () => {
    if (modal.hidden) return;
    stopModalSlideTimer();
    modalVideo.pause();
    modalVideo.removeAttribute('src');
    modalVideo.removeAttribute('poster');
    modalVideo.load();
    modalVideo.hidden = false;
    if (modalImage) {
      modalImage.hidden = true;
      modalImage.removeAttribute('src');
    }
    modal.hidden = true;
    document.body.style.overflow = '';
    resumeVisiblePhotoAuto();
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
    lastTrigger = null;
  };

  allCards.forEach((card) => {
    card.addEventListener('click', () => openModal(card));
  });

  modalClose.addEventListener('click', closeModal);
  modalPrev.addEventListener('click', () => {
    if (modalMode === 'photo') {
      showModalSlide(activeSlideIndex - 1, false);
    } else {
      loadModalVideo(activeVideoIndex - 1);
    }
  });
  modalNext.addEventListener('click', () => {
    if (modalMode === 'photo') {
      showModalSlide(activeSlideIndex + 1, false);
    } else {
      loadModalVideo(activeVideoIndex + 1);
    }
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (modal.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (modalMode === 'photo') showModalSlide(activeSlideIndex - 1, false);
      else loadModalVideo(activeVideoIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (modalMode === 'photo') showModalSlide(activeSlideIndex + 1, false);
      else loadModalVideo(activeVideoIndex + 1);
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopCardPreview();
      pauseShowreel();
      pauseAllPhotoAuto();
    } else if (modal.hidden) {
      resumeShowreelMuted();
      resumeVisiblePhotoAuto();
    }
  });
})();
