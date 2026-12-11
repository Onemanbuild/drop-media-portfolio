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
  let unmutedCard = null;
  let hoveredVideoCard = null;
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

  /* ---- Inline Video Card Preview & 1-Tap Sound (No Popup Required) ---- */
  const stopCardPreview = () => {
    if (!previewCard) return;
    const card = previewCard;
    previewCard = null;
    if (unmutedCard === card) unmutedCard = null;
    card.classList.remove('is-previewing', 'is-unmuted');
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

  const setCardUnmutedState = (card, v, live, shouldUnmute) => {
    if (!v || !live) return;
    if (shouldUnmute) {
      pauseShowreel();
      v.muted = false;
      v.defaultMuted = false;
      unmutedCard = card;
      card.classList.add('is-unmuted');
      live.textContent = 'ກຳລັງຫຼິ້ນສຽງ';
      if (v.paused) v.play().catch(() => {});
    } else {
      v.muted = true;
      v.defaultMuted = true;
      if (unmutedCard === card) unmutedCard = null;
      card.classList.remove('is-unmuted');
      live.textContent = 'ກົດເພື່ອເປີດສຽງ';
    }
  };

  const startCardPreview = (card, { unmute = false } = {}) => {
    if (!card || !card.dataset.video || !modal.hidden) return;
    if (previewCard === card) {
      if (unmute) {
        const existingV = card.querySelector('.card__video');
        const existingLive = card.querySelector('.card__live');
        setCardUnmutedState(card, existingV, existingLive, true);
      }
      return;
    }
    stopCardPreview();

    const thumb = card.querySelector('.card__thumb');
    if (!thumb) return;

    const v = document.createElement('video');
    v.className = 'card__video';
    v.src = card.dataset.video;
    v.muted = !unmute;
    v.defaultMuted = !unmute;
    v.loop = true;
    v.playsInline = true;
    v.autoplay = true;
    v.preload = 'auto';
    if (!unmute) v.setAttribute('muted', '');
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
    live.textContent = unmute ? 'ກຳລັງຫຼິ້ນສຽງ' : 'ກົດເພື່ອເປີດສຽງ';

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
      if (previewCard === card && v.currentTime > 0.02) {
        card.classList.add('is-previewing');
      }
      if (v.duration && Number.isFinite(v.duration)) {
        fill.style.width = `${Math.min(100, (v.currentTime / v.duration) * 100).toFixed(1)}%`;
      }
    });

    previewCard = card;
    if (unmute) {
      pauseShowreel();
      unmutedCard = card;
      card.classList.add('is-unmuted');
    }

    const playPromise = v.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        if (unmute && previewCard === card) {
          setCardUnmutedState(card, v, live, false);
        }
      });
    }
  };

  const toggleCardSound = (card) => {
    if (!card || !card.dataset.video) return;
    if (previewCard === card && unmutedCard === card) {
      const v = card.querySelector('.card__video');
      const live = card.querySelector('.card__live');
      setCardUnmutedState(card, v, live, false);
    } else {
      startCardPreview(card, { unmute: true });
    }
  };

  // Inject subtle Fullscreen Lightbox expand button (⤢) on each video card
  videoCards.forEach((card) => {
    const thumb = card.querySelector('.card__thumb');
    if (!thumb || thumb.querySelector('.card__expand')) return;
    const expandBtn = document.createElement('span');
    expandBtn.className = 'card__expand';
    expandBtn.setAttribute('role', 'button');
    expandBtn.setAttribute('tabindex', '0');
    expandBtn.setAttribute('aria-label', 'ຂະຫຍາຍເຕັມຈໍ');
    expandBtn.innerHTML =
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>';
    expandBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openModalForCard(card, card);
    });
    expandBtn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        openModalForCard(card, card);
      }
    });
    thumb.appendChild(expandBtn);
  });

  /* ---- IG-Style Interactive Photo Carousels (5.5s Smooth Progress + 1:1 Swipe + Pause on Touch/Hover) ---- */
  const SLIDE_INTERVAL_MS = 5500;
  const RESUME_GRACE_MS = 900;
  const visiblePhotoCards = new Set();
  let pageScrolling = false;
  let pageScrollTimer = null;

  window.addEventListener(
    'scroll',
    () => {
      pageScrolling = true;
      if (pageScrollTimer) clearTimeout(pageScrollTimer);
      pageScrollTimer = setTimeout(() => {
        pageScrolling = false;
      }, 240);
    },
    { passive: true }
  );

  const preloadCardSlides = (card) => {
    if (card._preloaded) return;
    card._preloaded = true;
    (card._slides || []).forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
    });
  };

  const updatePhotoCardUI = (card) => {
    const total = card._slides.length;
    const idx = card._slideIdx;
    if (card._track) {
      card._track.style.transform = `translate3d(${-idx * 100}%, 0, 0)`;
    }
    const badge = card.querySelector('.card__duration');
    if (badge && total > 1) {
      badge.textContent = `${idx + 1} / ${total}`;
    }
    if (card._barFills) {
      card._barFills.forEach((fill, i) => {
        if (i < idx) {
          fill.style.transform = 'scaleX(1)';
        } else if (i > idx) {
          fill.style.transform = 'scaleX(0)';
        } else {
          fill.style.transform = `scaleX(${Math.min(1, Math.max(0, card._elapsed / SLIDE_INTERVAL_MS)).toFixed(4)})`;
        }
      });
    }
    if (card._prevBtn) card._prevBtn.hidden = idx === 0;
    if (card._nextBtn) card._nextBtn.hidden = idx === total - 1;
  };

  const goToPhotoSlide = (card, targetIdx, wrap = false) => {
    const total = card._slides.length;
    if (total <= 1) return;
    let nextIdx = targetIdx;
    if (wrap) {
      nextIdx = (targetIdx + total) % total;
    } else {
      nextIdx = Math.max(0, Math.min(total - 1, targetIdx));
    }
    card._slideIdx = nextIdx;
    card._elapsed = 0;
    updatePhotoCardUI(card);
  };

  const isCardPaused = (card) =>
    card._hovered ||
    card._touching ||
    card._dragging ||
    Date.now() < (card._graceUntil || 0) ||
    pageScrolling ||
    !modal.hidden ||
    document.hidden ||
    reduceMotion;

  let photoRafId = null;
  let lastRafTs = 0;

  const tickPhotoCarousels = (ts) => {
    if (!lastRafTs) lastRafTs = ts;
    const dt = Math.min(100, ts - lastRafTs);
    lastRafTs = ts;

    let anyActive = false;
    visiblePhotoCards.forEach((card) => {
      if (!card._slides || card._slides.length <= 1) return;
      const group = card.closest('[data-group]');
      if (group && group.hidden) return;
      anyActive = true;

      const paused = isCardPaused(card);
      card.classList.toggle('is-paused', paused && (card._hovered || card._touching || card._dragging));

      if (!paused) {
        card._elapsed += dt;
        if (card._elapsed >= SLIDE_INTERVAL_MS) {
          goToPhotoSlide(card, card._slideIdx + 1, true);
        } else if (card._barFills && card._barFills[card._slideIdx]) {
          const pct = Math.min(1, card._elapsed / SLIDE_INTERVAL_MS);
          card._barFills[card._slideIdx].style.transform = `scaleX(${pct.toFixed(4)})`;
        }
      }
    });

    if (anyActive) {
      photoRafId = requestAnimationFrame(tickPhotoCarousels);
    } else {
      photoRafId = null;
      lastRafTs = 0;
    }
  };

  const ensurePhotoLoop = () => {
    if (reduceMotion || photoRafId !== null) return;
    if (visiblePhotoCards.size > 0) {
      lastRafTs = 0;
      photoRafId = requestAnimationFrame(tickPhotoCarousels);
    }
  };

  const pauseAllPhotoCards = () => {
    if (photoRafId !== null) {
      cancelAnimationFrame(photoRafId);
      photoRafId = null;
      lastRafTs = 0;
    }
  };

  const resumeVisiblePhotoCards = () => {
    if (reduceMotion || !modal.hidden || document.hidden) return;
    ensurePhotoLoop();
  };

  photoCards.forEach((card, cardOrder) => {
    const slides = (card.dataset.slides || '').split(',').map((s) => s.trim()).filter(Boolean);
    card._slides = slides;
    card._slideIdx = 0;
    card._elapsed = 0;
    card._hovered = false;
    card._touching = false;
    card._dragging = false;
    card._suppressClick = false;
    card._graceUntil = Date.now() + 600 + cardOrder * 450;

    const thumb = card.querySelector('.card__thumb');
    if (!thumb || slides.length <= 1) return;

    // Build horizontal 1:1 swipe track holding all slides
    const firstImg = thumb.querySelector('img');
    const altBase = (firstImg && firstImg.alt) || card.dataset.title || '';
    const track = document.createElement('span');
    track.className = 'card__track';

    slides.forEach((src, i) => {
      const frame = document.createElement('span');
      frame.className = 'card__slide-frame';
      const img = document.createElement('img');
      img.src = src;
      img.width = 1080;
      img.height = 1350;
      img.alt = `${altBase} (${i + 1}/${slides.length})`;
      img.loading = i === 0 ? 'eager' : 'lazy';
      img.decoding = 'async';
      frame.appendChild(img);
      track.appendChild(frame);
    });

    if (firstImg) firstImg.remove();
    thumb.insertBefore(track, thumb.firstChild);
    card._track = track;

    // IG-style segmented top progress bars
    const bars = document.createElement('span');
    bars.className = 'card__bars';
    bars.setAttribute('aria-hidden', 'true');
    card._barFills = slides.map(() => {
      const b = document.createElement('span');
      b.className = 'card__bar';
      const fill = document.createElement('span');
      fill.className = 'card__bar-fill';
      b.appendChild(fill);
      bars.appendChild(b);
      return fill;
    });
    thumb.appendChild(bars);

    // Subtle IG-style Desktop hover left/right navigation arrows
    const prevBtn = document.createElement('span');
    prevBtn.className = 'card__arrow card__arrow--prev';
    prevBtn.setAttribute('role', 'button');
    prevBtn.setAttribute('aria-label', 'ສະໄລ້ກ່ອນໜ້າ');
    prevBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>';

    const nextBtn = document.createElement('span');
    nextBtn.className = 'card__arrow card__arrow--next';
    nextBtn.setAttribute('role', 'button');
    nextBtn.setAttribute('aria-label', 'ສະໄລ້ຕໍ່ໄປ');
    nextBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>';

    prevBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      goToPhotoSlide(card, card._slideIdx - 1, false);
    });
    nextBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      goToPhotoSlide(card, card._slideIdx + 1, false);
    });

    thumb.appendChild(prevBtn);
    thumb.appendChild(nextBtn);
    card._prevBtn = prevBtn;
    card._nextBtn = nextBtn;
    updatePhotoCardUI(card);

    // Desktop Hover -> Freeze progress immediately; leave -> calm resume
    if (canHover) {
      card.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch') return;
        card._hovered = true;
        preloadCardSlides(card);
      });
      card.addEventListener('pointerleave', () => {
        card._hovered = false;
        card._graceUntil = Date.now() + 450;
      });
    }

    // Native 1:1 Touch & Mouse Horizontal Drag + Hold-to-Pause (IG UX)
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let dx = 0;
    let axis = null; // 'x' | 'y' | null
    let pointerActive = false;

    const onStart = (x, y) => {
      pointerActive = true;
      card._touching = true;
      card._dragging = false;
      axis = null;
      dx = 0;
      startX = x;
      startY = y;
      startTime = Date.now();
      preloadCardSlides(card);
    };

    const onMove = (x, y, preventFn) => {
      if (!pointerActive) return;
      const curDx = x - startX;
      const curDy = y - startY;

      if (!axis) {
        if (Math.abs(curDx) < 7 && Math.abs(curDy) < 7) return;
        axis = Math.abs(curDx) > Math.abs(curDy) * 1.15 ? 'x' : 'y';
      }

      if (axis === 'x') {
        if (preventFn) preventFn();
        card._dragging = true;
        card._track.classList.add('is-dragging');
        const width = thumb.clientWidth || 320;
        // Soft rubber-band resistance at first & last slide
        let effectiveDx = curDx;
        if ((card._slideIdx === 0 && curDx > 0) || (card._slideIdx === slides.length - 1 && curDx < 0)) {
          effectiveDx = curDx * 0.28;
        }
        dx = effectiveDx;
        const basePct = -card._slideIdx * 100;
        const dragPct = (effectiveDx / width) * 100;
        card._track.style.transform = `translate3d(${(basePct + dragPct).toFixed(2)}%, 0, 0)`;
      }
    };

    const onEnd = () => {
      if (!pointerActive) return;
      pointerActive = false;
      card._touching = false;
      const wasDragging = card._dragging;
      card._dragging = false;
      card._track.classList.remove('is-dragging');

      const width = thumb.clientWidth || 320;
      const elapsed = Math.max(1, Date.now() - startTime);
      const velocity = Math.abs(dx) / elapsed;

      if (wasDragging) {
        card._suppressClick = true;
        setTimeout(() => {
          card._suppressClick = false;
        }, 120);

        const threshold = width * 0.16;
        if ((dx < -threshold || (dx < -24 && velocity > 0.35)) && card._slideIdx < slides.length - 1) {
          goToPhotoSlide(card, card._slideIdx + 1, false);
        } else if ((dx > threshold || (dx > 24 && velocity > 0.35)) && card._slideIdx > 0) {
          goToPhotoSlide(card, card._slideIdx - 1, false);
        } else {
          updatePhotoCardUI(card);
        }
        card._graceUntil = Date.now() + RESUME_GRACE_MS;
      } else {
        // User just held finger on slide to read (no swipe) -> calm grace before resuming
        card._graceUntil = Date.now() + RESUME_GRACE_MS;
      }
    };

    thumb.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length !== 1) return;
        onStart(e.touches[0].clientX, e.touches[0].clientY);
      },
      { passive: true }
    );
    thumb.addEventListener(
      'touchmove',
      (e) => {
        if (!pointerActive || e.touches.length !== 1) return;
        onMove(e.touches[0].clientX, e.touches[0].clientY, () => {
          if (e.cancelable) e.preventDefault();
        });
      },
      { passive: false }
    );
    thumb.addEventListener('touchend', onEnd, { passive: true });
    thumb.addEventListener('touchcancel', onEnd, { passive: true });

    // Mouse horizontal drag support on Desktop too
    thumb.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || e.target.closest('.card__arrow')) return;
      onStart(e.clientX, e.clientY);
      const handleMove = (ev) => onMove(ev.clientX, ev.clientY, () => ev.preventDefault());
      const handleUp = () => {
        window.removeEventListener('mousemove', handleMove);
        window.removeEventListener('mouseup', handleUp);
        onEnd();
      };
      window.addEventListener('mousemove', handleMove);
      window.addEventListener('mouseup', handleUp);
    });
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
            ensurePhotoLoop();
          } else {
            visiblePhotoCards.delete(card);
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
    photoCards.forEach((card) => visiblePhotoCards.add(card));
    ensurePhotoLoop();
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

  /* ---- Video Card Hover (Desktop) & Scroll-in-View Auto-Preview (Both + Offscreen Unmute Guard) ---- */
  if (!isTouchDevice) {
    videoCards.forEach((card) => {
      card.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch') return;
        hoveredVideoCard = card;
        if (unmutedCard) return; // Don't cut off a card the user is actively listening to
        if (previewTimer) clearTimeout(previewTimer);
        previewTimer = setTimeout(() => startCardPreview(card), 85);
      });
      card.addEventListener('pointerleave', () => {
        if (hoveredVideoCard === card) hoveredVideoCard = null;
        if (previewTimer) {
          clearTimeout(previewTimer);
          previewTimer = null;
        }
        if (previewCard === card && unmutedCard !== card) stopCardPreview();
      });
    });
  }

  if (!reduceMotion && 'IntersectionObserver' in window) {
    const inView = new Set();
    let scrollTimer = null;

    const pickCenterCard = () => {
      if (!modal.hidden || document.hidden) return;
      if (unmutedCard) return; // Keep playing the video the user unmuted while it's in view
      if (!isTouchDevice && hoveredVideoCard) return; // Respect active hover on Desktop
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
      } else if (!hoveredVideoCard) {
        stopCardPreview();
      }
    };

    const schedulePick = () => {
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(pickCenterCard, 110);
    };

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.28) {
            inView.add(entry.target);
          } else {
            inView.delete(entry.target);
            if (previewCard === entry.target) stopCardPreview();
          }
        });
        schedulePick();
      },
      { threshold: [0, 0.28, 0.6] }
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

  /* ---- Interactive Service Columns -> Quick-Jump to Matching Format ---- */
  const showcaseEl = document.getElementById('showcase');
  document.querySelectorAll('[data-jump-filter]').forEach((item) => {
    const jump = () => {
      const targetFilter = item.dataset.jumpFilter || 'all';
      applyFilter(targetFilter);
      if (showcaseEl) {
        showcaseEl.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
    };
    item.addEventListener('click', jump);
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        jump();
      }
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
    card.addEventListener('click', (e) => {
      if (card._suppressClick || e.target.closest('.card__arrow') || e.target.closest('.card__expand')) return;
      if (card.dataset.video) {
        toggleCardSound(card);
        return;
      }
      openModalForCard(card, card);
    });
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
