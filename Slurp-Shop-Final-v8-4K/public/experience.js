document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchDevice = window.matchMedia('(hover: none), (pointer: coarse)').matches;

  // Preloader
  const preloader = document.getElementById('preloader');
  const progressBar = document.getElementById('preloaderProgress');
  const dismissPreloader = () => {
    if (!preloader) return;
    if (progressBar) progressBar.style.width = '100%';
    preloader.classList.add('is-loaded');
  };
  if (preloader && progressBar) {
    requestAnimationFrame(() => { progressBar.style.width = '78%'; });
    window.addEventListener('load', () => setTimeout(dismissPreloader, 160), { once: true });
    setTimeout(dismissPreloader, 750);
  }

  // Scroll progress bar & sticky topbar state
  const scrollProgress = document.getElementById('scrollProgress');
  const topbar = document.querySelector('.topbar');
  let scrollRaf = 0;
  const updateScrollUI = () => {
    scrollRaf = 0;
    const y = window.scrollY;
    if (topbar) topbar.classList.toggle('is-scrolled', y > 24);
    if (scrollProgress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, Math.max(0, (y / max) * 100)) : 0;
      scrollProgress.style.width = `${pct.toFixed(2)}%`;
    }
  };
  window.addEventListener('scroll', () => {
    if (!scrollRaf) scrollRaf = requestAnimationFrame(updateScrollUI);
  }, { passive: true });
  updateScrollUI();

  // Text glide / entrance reveals
  if (!prefersReducedMotion) {
    const glideSelectors = [
      '.hero-copy .kicker',
      '.hero-copy h1',
      '.hero-copy p',
      '.hero-actions .btn',
      '.hero-stats > div',
      '.stock-head .kicker',
      '.stock-head h2',
      '.stock-tools .search',
      '.stock-tools .btn',
      '.trust-heading .kicker',
      '.trust-heading h2',
      '.trust-heading p',
      '.trust-card',
      '.trust-foot',
      '.services-head .kicker',
      '.services-head h2',
      '.services-head p',
      '.service-card',
      '.specs-strip',
      '.how-head .kicker',
      '.how-head h2',
      '.how-head p',
      '.step-card',
      '.playbook-card',
      '.faq-head .kicker',
      '.faq-head h2',
      '.faq-head p',
      '.faq-item',
      'footer span'
    ];

    const glideEls = Array.from(document.querySelectorAll(glideSelectors.join(',')));
    glideEls.forEach((el, idx) => {
      el.classList.add('text-glide');
      el.style.setProperty('--glide-delay', `${Math.min(idx * 42, 340)}ms`);
    });

    const triggerGlide = (el) => el.classList.add('is-gliding');

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          triggerGlide(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.01, rootMargin: '0px 0px 90px 0px' });

    glideEls.forEach((el) => observer.observe(el));

    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', () => {
        const targetId = link.getAttribute('href').slice(1);
        const targetSection = targetId ? document.getElementById(targetId) : null;
        if (targetSection) {
          setTimeout(() => {
            targetSection.querySelectorAll('.text-glide').forEach(triggerGlide);
          }, 180);
        }
      });
    });

    const revealVisible = () => {
      glideEls.forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight + 140) triggerGlide(el);
      });
    };

    setTimeout(revealVisible, 120);
    window.addEventListener('scroll', revealVisible, { passive: true });
    setTimeout(() => glideEls.forEach(triggerGlide), 1600);

    const cardsContainer = document.getElementById('cards');
    if (cardsContainer) {
      const animateCardTexts = () => {
        cardsContainer.querySelectorAll('.account-card').forEach((cardEl, cIdx) => {
          if (cardEl.dataset.glideBound) return;
          cardEl.dataset.glideBound = '1';
          const parts = cardEl.querySelectorAll('h3, .ref, .description, .meta span, .price, .purchase-btn');
          parts.forEach((pEl, pIdx) => {
            pEl.classList.add('card-text-glide');
            pEl.style.setProperty('--glide-delay', `${Math.min(cIdx * 60 + pIdx * 28, 380)}ms`);
            requestAnimationFrame(() => requestAnimationFrame(() => pEl.classList.add('is-gliding')));
          });
        });
      };
      animateCardTexts();
      new MutationObserver(animateCardTexts).observe(cardsContainer, { childList: true, subtree: true });
    }

    const detailDialog = document.getElementById('account-detail-dialog');
    const detailBody = document.getElementById('account-detail-body');
    if (detailDialog && detailBody) {
      const animateModalTexts = () => {
        const targets = detailDialog.querySelectorAll('.kicker, h2, p, .detail-facts > div, .admin-stock-toggle');
        targets.forEach((el, i) => {
          el.classList.remove('is-gliding');
          el.classList.add('modal-text-glide');
          el.style.setProperty('--glide-delay', `${Math.min(i * 32, 280)}ms`);
          requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-gliding')));
        });
      };
      new MutationObserver(animateModalTexts).observe(detailBody, { childList: true, subtree: true });
      detailDialog.addEventListener('click', () => setTimeout(animateModalTexts, 20));
    }
  }

  // Pointer-reactive surface spotlight & magnetic controls
  if (!isTouchDevice && !prefersReducedMotion) {
    document.addEventListener('pointermove', (e) => {
      const target = e.target.closest('[data-spotlight], .account-card');
      if (!target) return;
      const rect = target.getBoundingClientRect();
      target.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
      target.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
    }, { passive: true });

    document.addEventListener('mousemove', (e) => {
      const mag = e.target.closest('[data-magnetic]');
      if (!mag) return;
      const rect = mag.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.2;
      mag.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(1.03)`;
    }, { passive: true });

    document.addEventListener('mouseout', (e) => {
      const mag = e.target.closest('[data-magnetic]');
      if (mag && !mag.contains(e.relatedTarget)) {
        mag.style.transform = '';
      }
    });
  }

  // Interactive 3D tilt on Hero Stage
  const heroStage = document.getElementById('heroStage');
  if (heroStage && !isTouchDevice && !prefersReducedMotion) {
    const heroOrb = heroStage.querySelector('.orb');
    const heroCube = heroStage.querySelector('.cube');
    heroStage.addEventListener('mousemove', (e) => {
      const rect = heroStage.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      if (heroOrb) heroOrb.style.transform = `translate3d(${(nx * -10).toFixed(1)}px, ${(ny * -10).toFixed(1)}px, 0)`;
      if (heroCube) heroCube.style.transform = `rotateX(${(ny * -10).toFixed(1)}deg) rotateY(${(nx * 12).toFixed(1)}deg) scale(1.07) translateZ(52px)`;
    }, { passive: true });
    heroStage.addEventListener('mouseleave', () => {
      if (heroOrb) heroOrb.style.transform = '';
      if (heroCube) heroCube.style.transform = '';
    });
  }

  // Custom circular cursor + soft blurred trail. Keep it enabled even when
  // reduced-motion is requested: the cursor is an essential pointer affordance.
  if (!isTouchDevice) {
    const dot = document.getElementById('cursorDot');
    const ring = document.getElementById('cursorRing');
    const trail = document.getElementById('cursorTrail');
    const cursorText = document.getElementById('cursorText');

    if (dot && ring) {
      document.body.classList.add('has-custom-cursor');
      let mouseX = window.innerWidth / 2;
      let mouseY = window.innerHeight / 2;
      let ringX = mouseX;
      let ringY = mouseY;
      let trailX = mouseX;
      let trailY = mouseY;
      let lastX = mouseX;
      let lastY = mouseY;
      let trailAngle = 0;
      let visible = false;
      const accountDetailDialog = document.getElementById('account-detail-dialog');

      const cursorCoordinates = (event) => {
        if (accountDetailDialog?.open && accountDetailDialog.contains(dot)) {
          const rect = accountDetailDialog.getBoundingClientRect();
          return { x: event.clientX - rect.left, y: event.clientY - rect.top };
        }
        return { x: event.clientX, y: event.clientY };
      };

      window.addEventListener('mousemove', (e) => {
        const point = cursorCoordinates(e);
        mouseX = point.x;
        mouseY = point.y;
        if (!visible) {
          visible = true;
          dot.style.opacity = '1';
          ring.style.opacity = '1';
          if (trail) trail.style.opacity = '1';
        }
        const dx = mouseX - lastX;
        const dy = mouseY - lastY;
        if (Math.hypot(dx, dy) > 0.5) trailAngle = Math.atan2(dy, dx) * 180 / Math.PI;
        lastX = mouseX; lastY = mouseY;
        dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      }, { passive: true });

      const hideCursor = () => {
        visible = false;
        dot.style.opacity = '0';
        ring.style.opacity = '0';
        if (trail) trail.style.opacity = '0';
      };
      window.addEventListener('blur', hideCursor);
      document.addEventListener('mouseleave', hideCursor);
      document.addEventListener('mouseenter', () => {
        // The next pointermove reveals the cursor at the real pointer position.
      });

      const animateRing = () => {
        ringX += (mouseX - ringX) * 0.17;
        ringY += (mouseY - ringY) * 0.17;
        ring.style.transform = `translate3d(${ringX.toFixed(2)}px, ${ringY.toFixed(2)}px, 0)`;
        trailX += (mouseX - trailX) * 0.11;
        trailY += (mouseY - trailY) * 0.11;
        if (trail) {
          trail.style.transform = `translate3d(${trailX.toFixed(2)}px, ${trailY.toFixed(2)}px, 0) rotate(${trailAngle.toFixed(1)}deg)`;
        }
        requestAnimationFrame(animateRing);
      };
      requestAnimationFrame(animateRing);

      const interactiveSelector = 'a, button, input, select, textarea, [data-account], [data-cursor]';
      document.addEventListener('mouseover', (e) => {
        const target = e.target.closest(interactiveSelector);
        if (target) {
          const label = target.getAttribute('data-cursor') || (target.hasAttribute('data-account') ? 'VIEW' : '');
          if (cursorText) cursorText.textContent = label;
          ring.classList.add('is-hover');
          dot.classList.add('is-hover');
        }
      });

      document.addEventListener('mouseout', (e) => {
        const target = e.target.closest(interactiveSelector);
        if (target && (!e.relatedTarget || !target.contains(e.relatedTarget))) {
          ring.classList.remove('is-hover');
          dot.classList.remove('is-hover');
          if (cursorText) cursorText.textContent = '';
        }
      });

      // Native dialogs are promoted to the browser top layer. A cursor node
      // left directly under <body> is painted underneath an open dialog, so
      // move the cursor visuals into the account-details dialog while it is
      // open, then restore them to <body> when it closes.
      const cursorNodes = [trail, dot, ring].filter(Boolean);
      if (accountDetailDialog && cursorNodes.length) {
        const restoreCursorLayer = () => {
          cursorNodes.forEach((node) => document.body.appendChild(node));
        };
        accountDetailDialog.addEventListener('close', restoreCursorLayer);
        accountDetailDialog.addEventListener('cancel', () => {
          // Let the browser complete its native Escape close, then restore.
          requestAnimationFrame(restoreCursorLayer);
        });
      }
    }
  }

  // Subtle parallax on hero art
  const parallaxTargets = document.querySelectorAll('[data-parallax]');
  if (parallaxTargets.length && !prefersReducedMotion && !isTouchDevice) {
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      parallaxTargets.forEach((el) => {
        const speed = parseFloat(el.getAttribute('data-parallax')) || 0.05;
        el.style.transform = `translate3d(0, ${(y * speed).toFixed(1)}px, 0)`;
      });
    }, { passive: true });
  }

  // 4K / HiDPI Slurp Bioluminescent Field & Constellation Canvas
  const canvas = document.getElementById('particleCanvas');
  if (canvas && !prefersReducedMotion) {
    const ctx = canvas.getContext('2d', { alpha: true });
    let dpr = Math.min(window.devicePixelRatio || 1, 4);
    let cssW = window.innerWidth;
    let cssH = window.innerHeight;

    const resizeCanvas = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 4);
      cssW = window.innerWidth;
      cssH = window.innerHeight;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();

    const pointer = { x: -9999, y: -9999 };
    window.addEventListener('mousemove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
    window.addEventListener('mouseleave', () => { pointer.x = -9999; pointer.y = -9999; });
    window.addEventListener('resize', resizeCanvas, { passive: true });

    const palette = [
      '0, 229, 255',    // electric slurp cyan
      '56, 189, 248',   // arctic sky
      '186, 230, 253',  // frost ice
      '255, 46, 99'     // rare crimson spark
    ];

    const count = Math.min(82, Math.max(34, Math.floor(cssW / 20)));
    const particles = Array.from({ length: count }, (_, i) => {
      const depth = Math.random() * 0.8 + 0.35;
      const isSpark = i % 15 === 0;
      const color = isSpark ? palette[3] : palette[i % 3];
      return {
        x: Math.random() * cssW,
        y: Math.random() * cssH,
        r: (Math.random() * 1.65 + 0.65) * depth,
        vx: (Math.random() - 0.5) * 0.22 * depth,
        vy: -(Math.random() * 0.24 + 0.06) * depth,
        a: (Math.random() * 0.42 + 0.16) * depth,
        phase: Math.random() * Math.PI * 2,
        color,
        glow: depth > 0.85 || isSpark
      };
    });

    let t = 0;
    const draw = () => {
      t += 0.016;
      ctx.clearRect(0, 0, cssW, cssH);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x = (p.x + p.vx + Math.sin(t + p.phase) * 0.06 + cssW) % cssW;
        p.y = (p.y + p.vy + cssH) % cssH;

        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const d = Math.hypot(dx, dy);

        if (d < 140 && d > 0) {
          const f = (140 - d) / 140;
          p.x += (dx / d) * f * 1.25;
          p.y += (dy / d) * f * 1.25;

          // Subtle cyan energy filament near cursor
          if (d < 120) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.strokeStyle = `rgba(0, 229, 255, ${(1 - d / 120) * 0.16})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }

        const alpha = p.a * (0.8 + 0.2 * Math.sin(t * 1.8 + p.phase));

        if (p.glow) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 3.4, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${p.color}, ${(alpha * 0.14).toFixed(3)})`;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      requestAnimationFrame(draw);
    };
    draw();
  }
});
