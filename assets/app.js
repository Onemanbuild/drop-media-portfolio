(() => {
  'use strict';

  /* ---- Instant Scroll-to-Top Guard on Reload (Prevents Mobile Mid-Page Jump) ---- */
  if (!window.location.hash && 'scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  const resetTopInstant = () => {
    if (window.location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  };
  resetTopInstant();
  window.addEventListener('pageshow', resetTopInstant);
  window.addEventListener('load', () => {
    resetTopInstant();
    requestAnimationFrame(resetTopInstant);
  });

  const allCards = Array.from(document.querySelectorAll('.card'));
  const videoCards = Array.from(document.querySelectorAll('.card[data-video]'));
  const photoCards = Array.from(document.querySelectorAll('.card[data-slides]'));
  const groups = Array.from(document.querySelectorAll('[data-group]'));
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));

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

  const showreel = document.getElementById('showreel');
  const showreelVideo = document.getElementById('showreel-video');
  const showreelSound = document.getElementById('showreel-sound');
  const srProgressFill = document.getElementById('showreel-progress-fill');

  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isTouchDevice = !canHover || window.matchMedia('(pointer: coarse)').matches;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let activeCardIndex = -1;
  let activeModalMode = 'video';
  let activeSlides = [];
  let activeSlideIndex = 0;
  let lastTrigger = null;
  let previewCard = null;
  let previewTimer = null;
  let showreelInView = true;

  /* ---- Scroll Reveal for Studio Pillars & Contact Paper Band ---- */
  const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));
  if (!reduceMotion && 'IntersectionObserver' in window && revealEls.length) {
    const revIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revIO.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );
    revealEls.forEach((el) => revIO.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---- Helper: Pause / Resume Hero Showreel ---- */
  const pauseShowreel = () => {
    if (!showreel || !showreelVideo) return;
    showreelVideo.muted = true;
    showreelVideo.defaultMuted = true;
    showreelVideo.controls = false;
    showreel.classList.remove('is-unmuted');
    showreelVideo.pause();
  };

  const resumeShowreelMuted = () => {
    if (!showreel || !showreelVideo || reduceMotion || !modal.hidden) return;
    showreelVideo.muted = true;
    showreelVideo.defaultMuted = true;
    showreelVideo.playsInline = true;
    showreelVideo.setAttribute('playsinline', '');
    showreelVideo.setAttribute('webkit-playsinline', 'true');
    showreelVideo.play().catch(() => {});
  };

  /* ---- Inline Video Card Preview (Muted, Single Active) ---- */
  const stopCardPreview = () => {
    if (!previewCard) return;
    const card = previewCard;
    previewCard = null;
    card.classList.remove('is-previewing');
    const v = card.querySelector('.card__video');
    if (v) {
      try {
        v.pause();
        v.removeAttribute('src');
        v.load();
      } catch (_) {}
      v.remove();
    }
    const bar = card.querySelector('.card__progress');
    if (bar) bar.remove();
    const live = card.querySelector('.card__live');
    if (live) live.remove();
  };

  const startCardPreview = (card) => {
    if (!card || !card.dataset.video || !modal.hidden) return;
    if (previewCard === card) return;
    stopCardPreview();

    const thumb = card.querySelector('.card__thumb');
    if (!thumb) return;

    const v = document.createElement('video');
    v.className = 'card__video';
    v.src = card.dataset.video;
    v.muted = true;
    v.defaultMuted = true;
    v.loop = true;
    v.playsInline = true;
    v.autoplay = true;
    v.preload = 'auto';
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', 'true');
    v.setAttribute('aria-hidden', 'true');

    const progress = document.createElement('span');
    progress.className = 'card__progress';
    const fill = document.createElement('span');
    fill.className = 'card__progress-fill';
    progress.appendChild(fill);

    const live = document.createElement('span');
    live.className = 'card__live';
    live.textContent = 'ກົດເພື່ອເປີດສຽງ';

    thumb.appendChild(v);
    thumb.appendChild(progress);
    thumb.appendChild(live);

    const markPlaying = () => {
      if (previewCard === card) card.classList.add('is-previewing');
    };

    v.addEventListener('playing', markPlaying);
    v.addEventListener('canplay', () => {
      if (previewCard === card && v.paused) {
        v.play().catch(() => {});
      }
    });
    v.addEventListener('timeupdate', () => {
      if (v.duration && Number.isFinite(v.duration)) {
        fill.style.width = `${Math.min(100, (v.currentTime / v.duration) * 100).toFixed(1)}%`;
      }
    });

    previewCard = card;
    const playPromise = v.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  };

  /* ---- Zero-Click Smooth Horizontal Auto-Sliding Photo Carousels ---- */
  const SLIDE_INTERVAL_MS = 2600;
  const SLIDE_TRANSITION_MS = 520;
  const preloadedUrls = new Set();
  const visiblePhotoCards = new Set();

  const preloadUrl = (url) => {
    if (!url || preloadedUrls.has(url)) return;
    preloadedUrls.add(url);
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  };

  const preloadCardSlides = (card) => {
    (card._slides || []).forEach(preloadUrl);
  };

  const clearPhotoCardTimer = (card) => {
    if (card._autoTimer) {
      clearTimeout(card._autoTimer);
      card._autoTimer = null;
    }
  };

  const schedulePhotoCardAuto = (card, delayMs = SLIDE_INTERVAL_MS) => {
    clearPhotoCardTimer(card);
    if (reduceMotion || !modal.hidden || document.hidden) return;
    if (!visiblePhotoCards.has(card)) return;
    if (!card._slides || card._slides.length <= 1) return;
    const group = card.closest('[data-group]');
    if (group && group.hidden) return;

    card._autoTimer = setTimeout(() => {
      if (!visiblePhotoCards.has(card) || !modal.hidden || document.hidden || card._hovered) {
        return;
      }
      transitionPhotoCard(card, 1);
      schedulePhotoCardAuto(card, SLIDE_INTERVAL_MS);
    }, delayMs);
  };

  const pauseAllPhotoCards = () => {
    photoCards.forEach(clearPhotoCardTimer);
  };

  const resumeVisiblePhotoCards = () => {
    if (reduceMotion || !modal.hidden || document.hidden) return;
    visiblePhotoCards.forEach((card, idx) => {
      if (!card._hovered) {
        schedulePhotoCardAuto(card, 1200 + (idx % 3) * 650);
      }
    });
  };

  const transitionPhotoCard = (card, delta) => {
    const slides = card._slides;
    if (!slides || slides.length <= 1 || card._animating) return;

    const nextIdx = (card._slideIdx + delta + slides.length) % slides.length;
    if (nextIdx === card._slideIdx) return;

    const thumb = card.querySelector('.card__thumb');
    const currentImg = thumb && thumb.querySelector('.card__slide.is-current');
    if (!thumb || !currentImg) return;

    card._animating = true;
    card._slideIdx = nextIdx;

    const nextImg = document.createElement('img');
    nextImg.className = `card__slide ${delta >= 0 ? 'is-enter-right' : 'is-enter-left'}`;
    nextImg.src = slides[nextIdx];
    nextImg.alt = currentImg.alt;
    nextImg.width = currentImg.width || 1080;
    nextImg.height = currentImg.height || 1350;
    nextImg.decoding = 'async';

    thumb.insertBefore(nextImg, currentImg.nextSibling);
    void nextImg.offsetWidth;

    currentImg.classList.remove('is-current');
    currentImg.classList.add(delta >= 0 ? 'is-leave-left' : 'is-leave-right');
    nextImg.classList.remove('is-enter-right', 'is-enter-left');
    nextImg.classList.add('is-current');

    const badge = card.querySelector('.card__duration');
    if (badge) badge.textContent = `${nextIdx + 1} / ${slides.length}`;
    if (card._bars) {
      card._bars.forEach((b, i) => b.classList.toggle('is-active', i === nextIdx));
    }

    setTimeout(() => {
      currentImg.remove();
      card._animating = false;
    }, SLIDE_TRANSITION_MS + 40);
  };

  photoCards.forEach((card, cardOrder) => {
    const slides = (card.dataset.slides || '').split(',').map((s) => s.trim()).filter(Boolean);
    card._slides = slides;
    card._slideIdx = 0;
    card._animating = false;
    card._hovered = false;
    card._staggerDelay = 1700 + cardOrder * 750;

    const thumb = card.querySelector('.card__thumb');
    if (!thumb || slides.length <= 1) return;

    const bars = document.createElement('span');
    bars.className = 'card__bars';
    bars.setAttribute('aria-hidden', 'true');
    card._bars = slides.map((_, i) => {
      const b = document.createElement('span');
      b.className = 'card__bar' + (i === 0 ? ' is-active' : '');
      bars.appendChild(b);
      return b;
    });
    thumb.appendChild(bars);

    if (canHover) {
      card.addEventListener('pointerenter', () => {
        card._hovered = true;
        clearPhotoCardTimer(card);
        preloadCardSlides(card);
      });
      card.addEventListener('pointerleave', () => {
        card._hovered = false;
        schedulePhotoCardAuto(card, 1400);
      });
    }
  });

  if (photoCards.length && 'IntersectionObserver' in window) {
    const photoPreloadIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            preloadCardSlides(entry.target);
            photoPreloadIO.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '260px 0px' }
    );

    const photoActiveIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const card = entry.target;
          if (entry.isIntersecting && entry.intersectionRatio >= 0.35) {
            visiblePhotoCards.add(card);
            preloadCardSlides(card);
            if (!card._hovered && !card._autoTimer) {
              schedulePhotoCardAuto(card, card._staggerDelay || SLIDE_INTERVAL_MS);
            }
          } else {
            visiblePhotoCards.delete(card);
            clearPhotoCardTimer(card);
          }
        });
      },
      { threshold: [0, 0.35, 0.65] }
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

  /* ---- Hero Showreel: Separated Desktop (Auto-Unmuted) vs Mobile (Muted Instant Play) ---- */
  if (showreel && showreelVideo) {
    let hasLeftHero = false;

    const unmuteShowreel = () => {
      stopCardPreview();
      showreelVideo.muted = false;
      showreelVideo.defaultMuted = false;
      showreelVideo.controls = true;
      showreel.classList.add('is-unmuted');
      showreelVideo.play().catch(() => {});
    };

    const startHeroMuted = () => {
      showreelVideo.muted = true;
      showreelVideo.defaultMuted = true;
      showreelVideo.playsInline = true;
      showreelVideo.setAttribute('muted', '');
      showreelVideo.setAttribute('playsinline', '');
      showreelVideo.setAttribute('webkit-playsinline', 'true');
      showreelVideo.controls = false;
      showreel.classList.remove('is-unmuted');
      const p = showreelVideo.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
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
      } else if (showreelVideo.paused) {
        unmuteShowreel();
      }
    });

    if (!reduceMotion) {
      if (!isTouchDevice) {
        // DESKTOP WEB: Try unmuted autoplay first (zero click for sound when browser permits)
        showreelVideo.muted = false;
        showreelVideo.defaultMuted = false;
        showreelVideo.playsInline = true;
        const desktopPlay = showreelVideo.play();
        if (desktopPlay && typeof desktopPlay.then === 'function') {
          desktopPlay
            .then(() => {
              showreel.classList.add('is-unmuted');
              showreelVideo.controls = true;
            })
            .catch(() => {
              // Fresh browser blocked unmuted autoplay -> fallback cleanly to muted autoplay + highlight button
              startHeroMuted();
            });
        }
      } else {
        // MOBILE / TOUCH: Strictly muted + webkit-playsinline + canplay retries for reliable immediate motion
        startHeroMuted();
        const retryMobileHero = () => {
          if (showreelInView && !hasLeftHero && modal.hidden && showreelVideo.paused) {
            startHeroMuted();
          }
        };
        showreelVideo.addEventListener('loadedmetadata', retryMobileHero, { once: true });
        showreelVideo.addEventListener('canplay', retryMobileHero, { once: true });
        window.addEventListener('pageshow', retryMobileHero);
      }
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

  /* ---- Video Card Hover (Desktop) & Scroll-in-View Auto-Preview (Mobile/Touch) ---- */
  if (!isTouchDevice) {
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
      // Only defer to Hero when user is actively watching Hero WITH SOUND in view
      if (showreelInView && showreelVideo && !showreelVideo.paused && !showreelVideo.muted) return;

      const targetY = window.innerHeight * 0.48;
      let bestCard = null;
      let bestDist = Infinity;

      inView.forEach((card) => {
        const group = card.closest('[data-group]');
        if (group && group.hidden) return;
        const rect = card.getBoundingClientRect();
        if (rect.bottom < window.innerHeight * 0.14 || rect.top > window.innerHeight * 0.86) return;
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
      scrollTimer = setTimeout(pickCenterCard, 90);
    };

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.3) {
            inView.add(entry.target);
          } else {
            inView.delete(entry.target);
            if (previewCard === entry.target) stopCardPreview();
          }
        });
        schedulePick();
      },
      { threshold: [0, 0.3, 0.6] }
    );

    videoCards.forEach((card) => io.observe(card));
    window.addEventListener('scroll', schedulePick, { passive: true });
  }

  /* ---- Category Filter Tabs ---- */
  const applyFilter = (category) => {
    stopCardPreview();
    filterBtns.forEach((btn) => {
      const isMatch = btn.dataset.filter === category;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    });

    groups.forEach((group) => {
      const visible = category === 'all' || group.dataset.group === category;
      group.hidden = !visible;
    });

    resumeVisiblePhotoCards();
  };

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyFilter(btn.dataset.filter || 'all');
    });
  });

  /* ---- Unified Lightbox Modal (Video + Photo Carousel) ---- */
  const getVisibleCards = () =>
    allCards.filter((c) => {
      const g = c.closest('[data-group]');
      return !g || !g.hidden;
    });

  const renderModalSlide = () => {
    if (!activeSlides.length) return;
    modalImage.src = activeSlides[activeSlideIndex];
    modalImage.alt = `${modalTitle.textContent} (${activeSlideIndex + 1}/${activeSlides.length})`;
    modalCounter.textContent = `${activeSlideIndex + 1} / ${activeSlides.length}`;
  };

  const openModalForCard = (card, trigger) => {
    stopCardPreview();
    pauseShowreel();
    pauseAllPhotoCards();
    lastTrigger = trigger || card;

    const visibleList = getVisibleCards();
    activeCardIndex = visibleList.indexOf(card);
    modalTitle.textContent = card.dataset.title || '';
    modalTag.textContent = card.dataset.tag || '';
    modalStage.dataset.aspect = card.dataset.aspect || '9:16';

    if (card.dataset.slides) {
      activeModalMode = 'photo';
      activeSlides = card._slides || card.dataset.slides.split(',').map((s) => s.trim()).filter(Boolean);
      activeSlideIndex = card._slideIdx || 0;

      modalVideo.pause();
      modalVideo.removeAttribute('src');
      modalVideo.load();
      modalVideo.hidden = true;
      modalImage.hidden = false;

      preloadCardSlides(card);
      renderModalSlide();
    } else {
      activeModalMode = 'video';
      activeSlides = [];
      modalImage.hidden = true;
      modalImage.removeAttribute('src');

      modalVideo.hidden = false;
      modalVideo.poster = card.dataset.poster || '';
      modalVideo.src = card.dataset.video || '';
      modalVideo.muted = false;
      modalVideo.currentTime = 0;
      modalCounter.textContent = `${activeCardIndex + 1} / ${visibleList.length}`;
      modalVideo.play().catch(() => {});
    }

    modal.hidden = false;
    document.body.classList.add('modal-open');
    modalClose.focus();
  };

  const closeModal = () => {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    modalVideo.pause();
    modalVideo.removeAttribute('src');
    modalVideo.load();
    modalImage.removeAttribute('src');
    activeSlides = [];

    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
    if (showreelInView) {
      resumeShowreelMuted();
    }
    resumeVisiblePhotoCards();
  };

  const stepModal = (delta) => {
    if (activeModalMode === 'photo' && activeSlides.length) {
      activeSlideIndex = (activeSlideIndex + delta + activeSlides.length) % activeSlides.length;
      renderModalSlide();
      return;
    }
    const visibleList = getVisibleCards();
    if (!visibleList.length) return;
    const nextIdx = (activeCardIndex + delta + visibleList.length) % visibleList.length;
    openModalForCard(visibleList[nextIdx], lastTrigger);
  };

  allCards.forEach((card) => {
    card.addEventListener('click', () => openModalForCard(card, card));
  });

  modalClose.addEventListener('click', closeModal);
  modalPrev.addEventListener('click', () => stepModal(-1));
  modalNext.addEventListener('click', () => stepModal(1));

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
      stepModal(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepModal(1);
    }
  });

  /* ---- Touch Swipe Inside Photo Lightbox ---- */
  let touchStartX = 0;
  let touchStartY = 0;
  modalStage.addEventListener(
    'touchstart',
    (e) => {
      if (activeModalMode !== 'photo' || !e.touches.length) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    },
    { passive: true }
  );
  modalStage.addEventListener(
    'touchend',
    (e) => {
      if (activeModalMode !== 'photo' || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        stepModal(dx < 0 ? 1 : -1);
      }
    },
    { passive: true }
  );

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopCardPreview();
      pauseShowreel();
      pauseAllPhotoCards();
    } else if (modal.hidden) {
      if (showreelInView) resumeShowreelMuted();
      resumeVisiblePhotoCards();
    }
  });
})();
