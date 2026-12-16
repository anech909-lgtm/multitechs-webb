/* Multi Techs Solutions — progressive frontend interactions. */
(() => {
  'use strict';
  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));
  const menuToggle = $('.mobile-toggle');
  const mobileNav = $('#mobile-nav');
  const serviceToggle = $('.menu-caret');
  const serviceMenu = $('#service-menu');
  const themeToggle = $('.theme-toggle');
  const themeKey = 'mts-theme';
  const setTheme = theme => {
    document.documentElement.dataset.theme = theme;
    if (themeToggle) {
      const dark = theme === 'dark';
      themeToggle.setAttribute('aria-pressed', String(dark));
      themeToggle.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} theme`);
      themeToggle.title = `Switch to ${dark ? 'light' : 'dark'} theme`;
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0A1220' : '#FFFFFF');
  };
  let savedTheme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  try {
    const stored = localStorage.getItem(themeKey);
    if (stored === 'light' || stored === 'dark') savedTheme = stored;
  } catch { /* Storage may be unavailable. */ }
  setTheme(savedTheme);
  themeToggle?.addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    setTheme(theme);
    try { localStorage.setItem(themeKey, theme); } catch { /* Theme still works for this page view. */ }
  });
  const setMenu = (button, menu, open) => {
    if (!button || !menu) return;
    button.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    if (button === menuToggle) button.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  };
  menuToggle?.addEventListener('click', () => {
    const open = menuToggle.getAttribute('aria-expanded') !== 'true';
    setMenu(menuToggle, mobileNav, open);
    setMenu(serviceToggle, serviceMenu, false);
  });
  serviceToggle?.addEventListener('click', () => setMenu(serviceToggle, serviceMenu, serviceToggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.site-header')) {
      setMenu(serviceToggle, serviceMenu, false);
      setMenu(menuToggle, mobileNav, false);
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (serviceToggle?.getAttribute('aria-expanded') === 'true') { setMenu(serviceToggle, serviceMenu, false); serviceToggle.focus(); }
    if (menuToggle?.getAttribute('aria-expanded') === 'true') { setMenu(menuToggle, mobileNav, false); menuToggle.focus(); }
  });
  const navMedia = window.matchMedia('(max-width:1020px)');
  navMedia.addEventListener?.('change', () => {
    setMenu(serviceToggle, serviceMenu, false);
    setMenu(menuToggle, mobileNav, false);
  });

  // Semantic audit tabs keep the complete copy in the HTML for search and access.
  const stageChips = $$('[data-scene-stage]');
  const selectSceneStage = index => {
    stageChips.forEach(chip => chip.setAttribute('aria-pressed', String(Number(chip.dataset.sceneStage) === index)));
    document.dispatchEvent(new CustomEvent('mts:stage', { detail: index }));
  };
  $$('.audit-explorer').forEach(explorer => {
    const tabs = $$('[role="tab"]', explorer);
    const panels = $$('[role="tabpanel"]', explorer);
    const activate = (index, moveFocus = false) => {
      tabs.forEach((tab, i) => {
        const selected = i === index;
        tab.setAttribute('aria-selected', String(selected));
        tab.setAttribute('tabindex', selected ? '0' : '-1');
        tab.classList.toggle('is-active', selected);
        panels[i].hidden = !selected;
      });
      if (moveFocus) tabs[index].focus();
      selectSceneStage(index);
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(index));
      tab.addEventListener('keydown', event => {
        let next;
        if (event.key === 'ArrowDown') next = (index + 1) % tabs.length;
        if (event.key === 'ArrowUp') next = (index - 1 + tabs.length) % tabs.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = tabs.length - 1;
        if (next !== undefined) { event.preventDefault(); activate(next, true); }
      });
    });
    stageChips.forEach(chip => chip.addEventListener('click', () => activate(Number(chip.dataset.sceneStage))));
  });

  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('.depth-card').forEach(card => {
      const reset = () => { card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); };
      card.addEventListener('pointermove', event => {
        if (motionPreference.matches) return;
        const bounds = card.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - .5;
        const y = (event.clientY - bounds.top) / bounds.height - .5;
        card.style.setProperty('--rx', `${-y * 5}deg`);
        card.style.setProperty('--ry', `${x * 7}deg`);
      });
      card.addEventListener('pointerleave', reset);
      card.addEventListener('blur', reset);
      motionPreference.addEventListener?.('change', reset);
    });
  }

  const filters = $$('.filter-btn');
  const projects = $$('.portfolio-grid .project-card');
  filters.forEach(button => button.addEventListener('click', () => {
    filters.forEach(item => {
      const selected = item === button;
      item.classList.toggle('selected', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    let visible = 0;
    projects.forEach(project => {
      const show = button.dataset.filter === 'All work' || project.dataset.category === button.dataset.filter;
      project.hidden = !show;
      if (show) visible++;
    });
    $('#filter-count').textContent = `${visible} project${visible === 1 ? '' : 's'}`;
  }));

  const form = $('#project-form');
  const dialog = $('#brief-dialog');
  let briefText = '';
  let lastFocus;
  const closeDialog = () => { dialog.close(); lastFocus?.focus(); };
  if (form && dialog) {
    const preselected = new URLSearchParams(window.location.search).get('service');
    $$('input[name="services"]', form).forEach(input => { input.checked = input.dataset.slug === preselected; });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      const services = data.getAll('services');
      briefText = [
        'MULTI TECHS SOLUTIONS — TECHNOLOGY PROJECT BRIEF', '',
        `Name: ${String(data.get('name')).trim()}`,
        `Email: ${String(data.get('email')).trim()}`,
        `Company: ${String(data.get('company') || '').trim() || 'Not specified'}`,
        `Website: ${String(data.get('website') || '').trim() || 'Not specified'}`, '',
        `Areas to improve: ${services.length ? services.join(', ') : 'Open to recommendations'}`,
        `Indicative investment: ${data.get('budget')}`,
        `Ideal start: ${data.get('timeline')}`, '',
        'BUSINESS CHALLENGE & DESIRED OUTCOME', String(data.get('goals')).trim(), '',
        'Prepared locally. This brief has not been sent to Multi Techs Solutions.'
      ].join('\n');
      $('#brief-output').textContent = briefText;
      $('#copy-status').textContent = '';
      lastFocus = document.activeElement;
      dialog.showModal();
    });
    $('.dialog-close', dialog).addEventListener('click', closeDialog);
    dialog.addEventListener('click', (event) => {
      const rect = dialog.getBoundingClientRect();
      if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) closeDialog();
    });
    dialog.addEventListener('close', () => lastFocus?.focus());
    $('#download-brief').addEventListener('click', () => {
      const blob = new Blob([briefText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Multi-Techs-Solutions-Project-Brief.txt';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      $('#copy-status').textContent = 'Brief downloaded. You can now share it with Multi Techs Solutions.';
    });
    $('#copy-brief').addEventListener('click', async () => {
      try {
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
        await navigator.clipboard.writeText(briefText);
        $('#copy-status').textContent = 'Brief copied to your clipboard.';
      } catch {
        const range = document.createRange();
        range.selectNodeContents($('#brief-output'));
        const selection = window.getSelection();
        selection.removeAllRanges(); selection.addRange(range);
        $('#copy-status').textContent = 'Text selected. Use your device’s Copy command, or download the brief.';
      }
    });
  }

  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion:reduce)').matches) {
    const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('in-view'); reveal.unobserve(entry.target); }
    }), { threshold: 0.08, rootMargin: '0px 0px 25px 0px' });
    $$('.section-head, .intro-grid, .positioning-grid, .strategy-points article, .process-grid article, .values-grid article, .module-grid article').forEach(element => {
      // Keep everything in the initial viewport visible on first paint.
      if (element.getBoundingClientRect().top > window.innerHeight + 30) {
        element.classList.add('reveal-ready');
        reveal.observe(element);
      }
    });
    // A late hash jump should never leave its destination hidden.
    window.addEventListener('hashchange', () => $$('.reveal-ready').forEach(el => {
      if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in-view');
    }));
  }
})();
