
(() => {
  const lessonPopouts = new Set([
    'framing-dialog', 'lesson-title-popout', 'classroom-forecast', 'objective-vocabulary-panel', 'vocabulary-dialog',
    'lesson-standard-popout', 'instructional-routines-popout',
    'passage-animation-panel', 'box-construction-animation', 'enlarged-selection-panel',
    'lesson-reference-pane', 'lesson-long-division', 'lesson-written-solution',
    'nysed-regents-resources', 'nysed-reference-popout'
  ]);
  const expanded = '[data-equation-maximized],[data-image-expanded],[data-regents-expanded],[data-visual-expanded],[data-lesson-popout-expanded]';
  const geometry = ['position', 'inset', 'left', 'right', 'top', 'bottom', 'width',
    'height', 'max-width', 'max-height', 'min-width', 'min-height', 'margin', 'transform'];
  const titlebars = new WeakMap();
  let order = 0;
  let pendingReveal;
  let columnNavigation;
  let scrollRunway;

  function move(panel, host) {
    if (panel.parentElement === host) return;
    if (typeof host.moveBefore === 'function' && panel.isConnected) host.moveBefore(panel, null);
    else host.append(panel);
  }

  function orderCard(panel, reopening = false) {
    if (reopening || !panel.style.order) panel.style.order = String(++order);
  }

  function control(symbol, label, className, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = symbol;
    button.title = label;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', action);
    return button;
  }

  function prepareTitlebar(panel, closeCard) {
    if (titlebars.has(panel)) return;
    const home = panel.parentElement;
    const label = panel.getAttribute('aria-label') || panel.querySelector('h3,strong,h2')?.textContent.trim() || 'Lesson material';
    let header = panel.querySelector(':scope>header,:scope>.standard-handle,:scope>.web-tool-header,:scope>.objective-vocabulary-header,:scope>.vocabulary-dialog-header,:scope>.zoom-surface>.zoom-controls,:scope>.framing-dialog-card>.framing-dialog-top,:scope>form');
    if (!header) {
      header = document.createElement('header');
      const heading = panel.querySelector(':scope>h3,:scope>h2');
      if (heading) header.append(heading);
      panel.prepend(header);
    }
    if (!header.querySelector('h2,h3,strong') && !header.textContent.trim().match(/[\p{L}]{3}/u)) {
      const title = document.createElement('strong');
      title.textContent = label;
      header.prepend(title);
    }
    titlebars.set(panel, header);
    header.classList.add('lesson-popout-titlebar');

    let close = header.querySelector('[data-close],button[aria-label^="Close"]');
    if (!close) {
      close = control('×', 'Close ' + label, 'lesson-popout-close', () => {
        if (closeCard) closeCard();
        else if (panel.tagName === 'DIALOG') panel.close();
        else panel.hidden = true;
      });
      header.append(close);
    }
    if (!header.querySelector('[data-expand],[data-screen],[data-max],button[aria-label^="Maximize"],button[aria-label^="Expand"]') && !panel.classList.contains('nexus-illustrated-visual')) {
      let scaledSizeObserver;
      const expand = control('⛶', 'Expand ' + label, 'lesson-popout-expand', () => {
        const scaleText = panel.matches('[id^="nexus-framing-"],#lesson-title-popout,#learning-check-prompts,#enlarged-selection-panel,.nexus-solution-popout');
        const dockWidth = panel.getBoundingClientRect().width;
        const dockFont = getComputedStyle(panel).fontSize;
        const full = panel.toggleAttribute('data-lesson-popout-expanded');
        expand.textContent = full ? '❐' : '⛶';
        expand.title = full ? 'Restore ' + label + ' to column 2' : 'Expand ' + label;
        expand.setAttribute('aria-label', expand.title);
        if (closeCard) {
          panel.toggleAttribute('data-framing-expanded', full);
          move(panel, full ? document.body : home);
        } else {
          dock(panel);
          if (!full && !panel.hidden && panel.id === 'classroom-forecast') reveal(panel);
        }
        if (full && scaleText && dockWidth) {
          panel.style.setProperty('--lesson-docked-font', dockFont);
          const scale = () => {
            const ratio = panel.getBoundingClientRect().width / dockWidth;
            panel.style.setProperty('--lesson-expanded-scale', Math.max(1, Math.min(3, ratio)));
          };
          scale();
          scaledSizeObserver = new ResizeObserver(scale);
          scaledSizeObserver.observe(panel);
        } else if (!full) {
          scaledSizeObserver?.disconnect();
          panel.style.removeProperty('--lesson-docked-font');
          panel.style.removeProperty('--lesson-expanded-scale');
        }
        queueColumnRunway();
        expand.focus({preventScroll:true});
      });
      header.insertBefore(expand, close.parentElement === header ? close : null);
    }
  }

  function isLessonPopout(panel) {
    return lessonPopouts.has(panel.id) || panel.matches('.lesson-graph-review,.nexus-solution-popout,.nexus-illustrated-visual,.classroom-image-zoom');
  }

  function dock(panel) {
    if (panel?.hasAttribute('data-nexus-focus-window') && !panel.matches(expanded)) return true;
    const column = document.getElementById('nexus-overview-framing');
    if (!panel || !isLessonPopout(panel)) return false;
    if (panel.hasAttribute('data-regents-screen')) {
      panel.removeAttribute('data-lesson-dock');
      move(panel, document.body);
      return true;
    }
    if (!column) return false;
    if (panel.matches(expanded)) {
      panel.removeAttribute('data-lesson-dock');
      move(panel, document.body);
      return panel.hasAttribute('data-lesson-popout-expanded') || panel.hasAttribute('data-visual-expanded');
    }
    if (panel.hidden || (panel.tagName === 'DIALOG' && !panel.open)) return true;
    const opening = !panel.style.order;
    orderCard(panel);
    prepareTitlebar(panel);
    if (panel.parentElement !== column || !panel.hasAttribute('data-lesson-dock')) {
      for (const name of geometry) panel.style.removeProperty(name);
      delete panel.dataset.userPosition;
      delete panel.dataset.freePosition;
      delete panel.dataset.popoutPlacement;
      panel.setAttribute('data-lesson-dock', '');
      move(panel, column);
    }
    column.hidden = false;
    queueColumnRunway();
    if (opening) reveal(panel);
    return true;
  }

  function orderedCards(column) {
    return [...column.children].filter(card => card !== scrollRunway && !card.hidden && card.getClientRects().length)
      .sort((first, second) => Number(first.style.order) - Number(second.style.order));
  }

  function titleTop(card) {
    const title = titlebars.get(card) || card.querySelector('.lesson-popout-titlebar') || card;
    return title.getBoundingClientRect().top;
  }

  let runwayFrame;
  function queueColumnRunway() {
    if (runwayFrame) return;
    runwayFrame = requestAnimationFrame(() => {
      runwayFrame = null;
      const column = document.getElementById('nexus-overview-framing');
      if (column) updateColumnRunway(column);
    });
  }

  function updateColumnRunway(column) {
    if (!scrollRunway) {
      scrollRunway = document.createElement('div');
      scrollRunway.className = 'lesson-column-scroll-runway';
      scrollRunway.setAttribute('aria-hidden', 'true');
      column.append(scrollRunway);
    }
    const cards = orderedCards(column);
    const last = cards.at(-1);
    // Keep the last card reachable by native scrolling even after navigating back up.
    const height = cards.length > 1
      ? Math.max(0, Math.ceil(column.clientHeight - (last.getBoundingClientRect().bottom - titleTop(last))))
      : 0;
    scrollRunway.hidden = height === 0;
    scrollRunway.style.height = height + 'px';
  }

  function installColumnNavigation(column) {
    const rail = document.getElementById('passage-control-rail');
    if (!rail || columnNavigation) return;
    columnNavigation = document.createElement('div');
    columnNavigation.className = 'lesson-column-navigation';
    columnNavigation.setAttribute('role', 'group');
    columnNavigation.setAttribute('aria-label', 'Column 2 popout navigation');
    for (const [direction, symbol, label] of [[-1, '↑', 'Previous popout in column 2'], [1, '↓', 'Next popout in column 2']]) {
      const button = control(symbol, label, 'nexus-reveal-button', () => {
        const cards = orderedCards(column);
        const top = column.getBoundingClientRect().top + column.clientTop;
        const next = direction > 0
          ? (column.scrollTop < 2 ? cards[1] : cards.find(card => titleTop(card) > top + 2))
          : cards.findLast(card => titleTop(card) < top - 2);
        if (next) reveal(next);
        else column.scrollBy({top: direction * column.clientHeight * .8});
      });
      button.setAttribute('aria-controls', column.id);
      columnNavigation.append(button);
    }
    rail.prepend(columnNavigation);
    new ResizeObserver(queueColumnRunway).observe(column);
    queueColumnRunway();
  }

  function reveal(panel) {
    if (!panel) return;
    const scheduled = Boolean(pendingReveal);
    pendingReveal = panel;
    if (scheduled) return;
    requestAnimationFrame(() => {
      const latest = pendingReveal;
      pendingReveal = null;
      const column = document.getElementById('nexus-overview-framing');
      if (latest.parentElement !== column || latest.hidden || !latest.getClientRects().length) return;
      installColumnNavigation(column);
      updateColumnRunway(column);
      if (document.documentElement.dataset.nexusEdition === 'mobile' && innerWidth <= 700) {
        latest.scrollIntoView({block:'start', inline:'nearest'});
        return;
      }
      const first = orderedCards(column)[0];
      const top = column.getBoundingClientRect().top + column.clientTop;
      column.scrollTop = latest === first ? 0 : column.scrollTop + titleTop(latest) - top;
    });
  }

  window.revealNexusLessonPopout = reveal;
  window.dockNexusLessonPopout = dock;
  window.isNexusLessonPopout = isLessonPopout;
  window.installNexusColumnNavigation = installColumnNavigation;
  window.refreshNexusColumnNavigation = queueColumnRunway;
  window.orderNexusLessonPopout = orderCard;
  window.prepareNexusFramingCard = prepareTitlebar;

  new MutationObserver(records => {
    for (const {target: panel, attributeName} of records) {
      if (!isLessonPopout(panel)) continue;
      const closed = attributeName === 'hidden' ? panel.hidden : !panel.open;
      if (closed) {
        panel.style.removeProperty('order');
        queueColumnRunway();
        if (panel.hasAttribute('data-lesson-popout-expanded')) {
          panel.querySelector('.lesson-popout-expand')?.click();
        }
      } else {
        dock(panel);
      }
    }
  }).observe(document.body, {subtree:true, attributes:true, attributeFilter:['open','hidden']});
})();


(() => {
  const printSelector = '#nexus-print-center';
  const focusIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/><circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none"/></svg>';
  const columnTwo = '#nexus-overview-framing > :is(section,dialog,[data-lesson-dock]),' +
    '#nexus-overview-framing #learning-check-prompts,[data-popout-placement="column2"]';
  const focusPanels = columnTwo + ',#calculator-dialog[data-pane3-calculator]';
  const fullscreen = '[data-regents-screen],[data-equation-maximized],[data-image-expanded],' +
    '[data-visual-expanded],.illustrated-fullscreen,[data-lesson-popout-expanded]';
  const titlebars = ':scope>header,:scope>.web-tool-header,:scope>.calculator-header,' +
    ':scope>.student-tools-bar,:scope>.standard-handle,:scope>.objective-vocabulary-header,' +
    ':scope>.lesson-popout-titlebar,:scope>.vocabulary-dialog-header,:scope>.equation-card-heading,' +
    ':scope>.zoom-surface>.zoom-controls,:scope>.framing-dialog-card>.framing-dialog-top,' +
    ':scope>.chalk-tools,:scope>.face-clock-header,:scope>#notes-handle,:scope>form';
  const style = document.createElement('style');
  style.textContent = `
    html.nexus-popout-page-locked,html.nexus-popout-page-locked body {
      overflow:hidden!important;overscroll-behavior:none;
    }
    html body [data-nexus-focus-window] {
      overscroll-behavior:contain;
    }
    [data-nexus-focus-window]::backdrop {background:rgb(8 26 41 / 28%);touch-action:none}
    html body [data-nexus-focus-window] .nexus-focus-titlebar {
      cursor:grab!important;touch-action:none;user-select:none;
    }
    html body [data-nexus-focus-window][data-focus-dragging] .nexus-focus-titlebar {cursor:grabbing!important}
    html body [data-nexus-focus-window] .nexus-focus-sticky {position:sticky!important;top:0!important;z-index:206}
    html body [data-nexus-focus-window]>.nexus-focus-heading {
      display:flex;align-items:center;justify-content:space-between;gap:12px;
      position:sticky;top:0;z-index:206;flex:none;padding:6px 10px;
      background:var(--site-tint,#e1f5ef);color:var(--site-ink,#173451);
      border-bottom:1px solid var(--site-border,#8bbdb5);border-radius:6px;
      font:700 16px/1.3 Arial,sans-serif;
    }
    html body button.nexus-focus-toggle {display:none!important}
    html body :is(${focusPanels}):not(:is(${fullscreen})) button.nexus-focus-toggle {
      display:inline-grid!important;place-items:center;flex:none;width:38px;min-width:28px;height:38px;
      padding:4px;border:1px solid var(--site-border,#91b7c0);border-radius:6px;
      background:var(--site-surface,#fff);color:var(--site-ink,#173451);cursor:pointer;
    }
    html body button.nexus-focus-toggle[aria-pressed="true"] {
      background:var(--site-tint,#dceee9);outline:2px solid var(--site-accent,#258476);outline-offset:-2px;
    }
    html body #calculator-dialog .calculator-header>button.nexus-focus-toggle {
      width:40px!important;min-width:36px!important;height:40px!important;
    }
    html body #calculator-dialog[data-nexus-focus-window]>.calculator-header {justify-content:space-between!important}
    .nexus-focus-calculator-title {margin-right:auto;font:700 16px/1.25 Arial,sans-serif}
    .nexus-focus-toggle svg {display:block;width:21px;height:21px;pointer-events:none}
    .nexus-focus-heading button {flex:none;min-width:36px;min-height:36px;font-size:22px;cursor:pointer}
    html body #nexus-print-center .nexus-focus-heading h2 {margin:0!important}
    html body #material-content-viewport[data-nexus-material-focus]>:not(#material-frame,.nexus-focus-heading) {
      display:none!important;
    }
    html body #materials-dialog #material-content-viewport[data-nexus-material-focus]>#material-frame {
      display:block!important;position:relative!important;inset:auto!important;flex:1 1 0;
      width:100%!important;height:100%!important;min-height:0!important;max-height:none!important;
      margin:0!important;transform:none!important;
    }
    html body #material-content-viewport[data-nexus-material-focus]>.nexus-focus-heading {
      border-radius:0;
    }
  `;
  document.head.append(style);

  const controls = new WeakMap();
  const madeInert = new Set();
  let focused;
  let active;
  let queued = false;

  function nativeModal(panel) {
    return panel.matches(':modal');
  }

  function visible(panel) {
    if (panel.hidden || (panel.tagName === 'DIALOG' && !panel.open)) return false;
    const rect = panel.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && getComputedStyle(panel).visibility === 'visible';
  }

  function canFocus(panel) {
    return panel.isConnected && panel.matches(focusPanels) && !panel.matches(fullscreen) && visible(panel);
  }

  function installControl(panel) {
    const header = panel.querySelector(titlebars);
    if (!header || controls.get(panel)?.parentElement === header) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nexus-focus-toggle';
    button.title = 'Enter Focus mode';
    button.setAttribute('aria-label','Focus mode');
    button.setAttribute('aria-pressed','false');
    button.innerHTML = focusIcon;
    button.addEventListener('click', () => {
      if (!canFocus(panel)) return;
      if (focused?.panel === panel) {
        leaveFocus();
      } else {
        focused = {panel,button};
        sync();
      }
    });
    const windowControl = header.querySelector('[data-expand],[data-max],[data-screen],.lesson-popout-expand,#expand-calculator');
    if (windowControl) windowControl.before(button);
    else header.append(button);
    controls.set(panel,button);
  }

  function leaveFocus() {
    const button = focused?.material?.trigger || focused?.button;
    focused = undefined;
    sync();
    if (button?.isConnected) button.focus({preventScroll:true});
  }

  function apply(state, properties) {
    const {panel, geometry} = state;
    for (const [name, value] of Object.entries(properties)) {
      if (!geometry.has(name)) geometry.set(name, {
        value: panel.style.getPropertyValue(name),
        priority: panel.style.getPropertyPriority(name)
      });
      panel.style.setProperty(name, value, 'important');
      geometry.get(name).applied = panel.style.getPropertyValue(name);
    }
  }

  function position(state, left, top) {
    const rect = state.panel.getBoundingClientRect();
    const inset = 8;
    const width = state.native ? rect.width : Math.min(state.preferredWidth,innerWidth-2*inset);
    const x = Math.max(inset, Math.min(left, innerWidth - width - inset));
    const bottomLimit = state.native ? rect.height + inset : Math.min(180,innerHeight);
    const y = Math.max(state.native ? inset : 0, Math.min(top, innerHeight - bottomLimit));
    apply(state, {position:'fixed',left:x+'px',top:y+'px',right:'auto',bottom:'auto',margin:'0',transform:'none'});
    if (!state.native) apply(state,{width:width+'px',height:(innerHeight-y)+'px'});
  }

  function close(state) {
    const {panel, closer} = state;
    if (closer?.isConnected) closer.click();
    else if (panel.tagName === 'DIALOG') panel.close();
    else if (panel.matches(':popover-open') && !state.addedPopover) panel.hidePopover();
    else panel.hidden = true;
  }

  function titlebar(state) {
    const {panel} = state;
    const header = panel.querySelector(titlebars);
    state.closer = [...panel.querySelectorAll('button,[data-close]')].find(button =>
      button.matches('[data-close]') || /^close\b/i.test(button.getAttribute('aria-label') || button.title) ||
      /^(close|×|✕)$/i.test(button.textContent.trim()));
    if (header && !state.native) {
      if (panel.id === 'calculator-dialog') {
        const title = document.createElement('span');
        title.className = 'nexus-focus-calculator-title';
        title.textContent = panel.querySelector('#calculator-title')?.textContent.trim() || 'Calculator';
        header.prepend(title);
        state.temporaryTitle = title;
      }
      return header;
    }
    const bar = document.createElement('header');
    bar.className = 'nexus-focus-heading';
    const heading = panel.matches(printSelector) ? panel.querySelector(':scope>h2') : null;
    if (heading) {
      state.originalHeading = heading;
      state.headingAnchor = heading.nextSibling;
      bar.append(heading);
    } else {
      const label = document.createElement('strong');
      label.textContent = (state.material?.title || panel.getAttribute('aria-label')) ||
        document.getElementById(panel.getAttribute('aria-labelledby'))?.textContent.trim() ||
        header?.querySelector('h2,h3,strong,span')?.textContent.trim() ||
        panel.querySelector('h2,h3')?.textContent.trim() || 'Popout';
      bar.append(label);
    }
    const dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.textContent = '×';
    dismiss.setAttribute('aria-label',state.material ? 'Exit Focus mode' : 'Close popout');
    dismiss.addEventListener('click', () => state.material ? leaveFocus() : close(state));
    bar.append(dismiss);
    panel.prepend(bar);
    state.generatedBar = bar;
    return bar;
  }

  function lockBackground(state) {
    document.documentElement.classList.add('nexus-popout-page-locked');
    if (state.native) return;
    // Keep the original DOM and iframe sessions intact while disabling the branches outside this window.
    for (let node = state.panel; node && node !== document.body; node = node.parentElement) {
      for (const sibling of node.parentElement.children) {
        if (sibling !== node && !sibling.inert && !sibling.matches('script,style,link,template')) {
          sibling.inert = true;
          madeInert.add(sibling);
        }
      }
    }
  }

  function activate(panel) {
    const material = focused?.panel === panel ? focused.material : undefined;
    const state = {panel,native:nativeModal(panel),button:controls.get(panel),geometry:new Map(),drag:null,material};
    active = state;
    const initial = panel.getBoundingClientRect();
    const {display,overflow} = getComputedStyle(panel);
    state.role = panel.getAttribute('role');
    state.modal = panel.getAttribute('aria-modal');
    state.tabindex = panel.getAttribute('tabindex');
    state.label = panel.getAttribute('aria-label');
    panel.setAttribute('data-nexus-focus-window','');
    if (!state.native) {
      // A manual popover enters the browser's top layer without reparenting its controls.
      if (!panel.matches(':popover-open') && typeof panel.showPopover === 'function') {
        state.originalPopover = panel.getAttribute('popover');
        panel.setAttribute('popover','manual');
        try { panel.showPopover(); state.addedPopover = true; }
        catch { restoreAttribute(panel,'popover',state.originalPopover); }
      }
      if (panel.tagName !== 'DIALOG') panel.setAttribute('role','dialog');
      panel.setAttribute('aria-modal','true');
      state.preferredWidth = Math.min(850,Math.max(560,initial.width));
      const width = Math.min(innerWidth-16,state.preferredWidth);
      apply(state,{
        'box-sizing':'border-box',
        display:display === 'inline' ? 'block' : display,
        overflow:['flex','grid'].includes(display) && panel.querySelector('iframe') ? overflow : 'auto',
        'max-width':'calc(100vw - 16px)','max-height':'none',
        'min-width':'0','min-height':'0','z-index':'2147483647'
      });
      if (material) focusMaterialPassage(state);
      position(state,(innerWidth-width)/2,0);
      state.button?.setAttribute('aria-pressed','true');
      if (state.button) state.button.title = 'Exit Focus mode';
    }
    state.bar = titlebar(state);
    state.bar.classList.add('nexus-focus-titlebar');
    if (!state.generatedBar && !['absolute','fixed'].includes(getComputedStyle(state.bar).position)) {
      state.bar.classList.add('nexus-focus-sticky');
    }
    if (panel.matches(printSelector) && !state.label && state.originalHeading) {
      panel.setAttribute('aria-label',state.originalHeading.textContent.trim());
    }
    lockBackground(state);
    if (!state.native && !panel.contains(document.activeElement)) {
      if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex','-1');
      panel.focus({preventScroll:true});
    }
  }

  function restoreAttribute(panel, attribute, saved) {
    if (saved === null) panel.removeAttribute(attribute);
    else panel.setAttribute(attribute,saved);
  }

  function deactivate() {
    if (!active) return;
    const state = active;
    const {panel,bar} = state;
    active = null;
    bar.classList.remove('nexus-focus-titlebar','nexus-focus-sticky');
    if (state.originalHeading) panel.insertBefore(state.originalHeading,
      state.headingAnchor?.parentElement === panel ? state.headingAnchor : null);
    state.generatedBar?.remove();
    state.temporaryTitle?.remove();
    state.restoreMaterial?.();
    state.button?.setAttribute('aria-pressed','false');
    if (state.button) state.button.title = 'Enter Focus mode';
    panel.removeAttribute('data-nexus-focus-window');
    panel.removeAttribute('data-focus-dragging');
    for (const [name,{value,priority,applied}] of state.geometry) {
      if (panel.style.getPropertyValue(name) === applied) panel.style.setProperty(name,value,priority);
    }
    if (state.addedPopover) {
      if (panel.matches(':popover-open')) panel.hidePopover();
      restoreAttribute(panel,'popover',state.originalPopover);
    }
    restoreAttribute(panel,'aria-modal',state.modal);
    restoreAttribute(panel,'aria-label',state.label);
    restoreAttribute(panel,'role',state.role);
    restoreAttribute(panel,'tabindex',state.tabindex);
    for (const node of madeInert) node.inert = false;
    madeInert.clear();
    document.documentElement.classList.remove('nexus-popout-page-locked');
  }

  function sync() {
    queued = false;
    for (const panel of document.querySelectorAll(focusPanels)) installControl(panel);
    if (focused && !(focused.material ? materialIsCurrent(focused.material) : canFocus(focused.panel))) focused = undefined;
    const native = [...document.querySelectorAll('dialog:modal')].at(-1);
    const target = native ? (native.matches(printSelector) ? native : null) : focused?.panel;
    if (active?.panel === target) {
      if (active) lockBackground(active);
      return;
    }
    deactivate();
    if (target) activate(target);
  }

  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(sync);
  }

  document.addEventListener('pointerdown', event => {
    if (!active || active.drag || !event.isPrimary || event.button !== 0 || !active.bar.contains(event.target) ||
        event.target.closest('button,a,input,select,textarea,summary,[contenteditable]')) return;
    const {panel,bar} = active;
    const rect = panel.getBoundingClientRect();
    active.drag = {id:event.pointerId,dx:event.clientX-rect.left,dy:event.clientY-rect.top};
    bar.setPointerCapture(event.pointerId);
    panel.setAttribute('data-focus-dragging','');
    event.preventDefault();
    event.stopImmediatePropagation();
  },true);
  document.addEventListener('pointermove', event => {
    if (active?.drag?.id !== event.pointerId) return;
    position(active,event.clientX-active.drag.dx,event.clientY-active.drag.dy);
    event.preventDefault();
    event.stopImmediatePropagation();
  },true);
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    document.addEventListener(type,event => {
      if (active?.drag?.id !== event.pointerId) return;
      active.drag = null;
      active.panel.removeAttribute('data-focus-dragging');
    },true);
  }
  function onEscape(event) {
    if (!active || active.native || event.key !== 'Escape' || event.defaultPrevented ||
        active.panel.querySelector(':popover-open') || event.target.ownerDocument?.querySelector('.heading-controls-panel:popover-open')) return;
    event.preventDefault();
    event.stopPropagation();
    leaveFocus();
  }
  document.addEventListener('keydown',onEscape);
  window.addEventListener('resize',() => {
    if (!active?.geometry.has('left')) return;
    const bounds = active.panel.getBoundingClientRect();
    position(active,bounds.left,bounds.top);
  });
  document.addEventListener('toggle',schedule,true);
  document.addEventListener('fullscreenchange',schedule);
  const materialSections = {summary:'Lesson Overview',activity:'Activity',practice:'Application',cooldown:'Learning Check'};
  const questionCards = '.problem-question-card,.section-question-card';
  const lessonCards = '.im-c-card--lesson,.native-cooldown,.im-c-card--problem';
  const materialControlCards = new WeakMap();

  function materialIsCurrent({frame,card,doc,section}) {
    return frame.dataset.lessonSection === section && frame.contentDocument === doc && card.isConnected;
  }

  function updateMaterialButtons({card,button,title},pressed) {
    const buttons = new Set([button,...card.querySelectorAll('[data-material-focus-toggle]')]);
    for (const control of buttons) {
      if (materialControlCards.get(control) !== card) continue;
      control.setAttribute('aria-pressed',String(pressed));
      control.title = pressed ? 'Exit Focus mode' : 'Open ' + title + ' in Focus mode';
    }
  }

  function focusMaterialPassage(state) {
    const {material,panel} = state;
    const {card,doc,title} = material;
    const view = doc.defaultView;
    const scroll = [view.scrollX,view.scrollY];
    const branch = [];
    for (let node = card; node && node !== doc.documentElement; node = node.parentElement) {
      node.setAttribute('data-nexus-focus-branch','');
      branch.push(node);
    }
    card.setAttribute('data-nexus-focus-card','');
    const style = doc.createElement('style');
    style.textContent = `
      [data-nexus-focus-branch]:not([data-nexus-focus-card]) > :not([data-nexus-focus-branch],svg,style,script) {
        display:none!important;
      }
      html body main.lesson [data-nexus-focus-branch][data-nexus-focus-branch]:not([data-nexus-focus-card]) {
        display:block!important;width:100%!important;max-width:none!important;
        margin-inline:auto!important;box-sizing:border-box;
      }
      html body main.lesson [data-nexus-focus-branch][data-nexus-focus-card][data-nexus-focus-card] {
        width:100%!important;max-width:none!important;box-sizing:border-box;
      }
    `;
    doc.head.append(style);
    doc.addEventListener('keydown',onEscape);
    panel.setAttribute('data-nexus-material-focus','');
    panel.setAttribute('aria-label',title);
    updateMaterialButtons(material,true);
    apply(state,{display:'flex','flex-direction':'column',padding:'0',overflow:'hidden',
      background:'var(--site-surface,#fff)',border:'1px solid var(--site-border,#8bbdb5)'});
    requestAnimationFrame(() => {if (active === state) view.scrollTo(0,0);});
    state.restoreMaterial = () => {
      doc.removeEventListener('keydown',onEscape);
      style.remove();
      for (const node of branch) node.removeAttribute('data-nexus-focus-branch');
      card.removeAttribute('data-nexus-focus-card');
      panel.removeAttribute('data-nexus-material-focus');
      updateMaterialButtons(material,false);
      if (materialIsCurrent(material)) view.scrollTo(...scroll);
    };
  }

  function materialTitle(card,section) {
    if (section === 'summary') return materialSections.summary;
    const heading = card.querySelector('.compact-material-title,.im-c-problem__heading,h2,h3,h4')?.cloneNode(true);
    heading?.querySelectorAll('details,button,[aria-hidden="true"]').forEach(control => control.remove());
    return heading?.textContent.trim().replace(/\s+/g,' ') || materialSections[section];
  }

  function connectMaterialFocusControls() {
    const frame = document.getElementById('material-frame');
    const panel = document.getElementById('material-content-viewport');
    if (!frame || !panel) return;
    let observedDoc;
    const contentObserver = new MutationObserver(mount);

    function install(actions,card,section,doc) {
      const existing = actions.querySelector('[data-material-focus-toggle]');
      if (existing) {
        materialControlCards.set(existing,card);
        return;
      }
      const trigger = actions.parentElement.querySelector('summary');
      const button = doc.createElement('button');
      button.type = 'button';
      button.setAttribute('data-material-focus-toggle','');
      button.setAttribute('aria-label','Focus mode');
      button.setAttribute('aria-pressed','false');
      button.title = 'Open ' + materialTitle(card,section) + ' in Focus mode';
      button.innerHTML = focusIcon;
      button.firstElementChild.setAttribute('width','21');
      button.firstElementChild.setAttribute('height','21');
      materialControlCards.set(button,card);
      button.addEventListener('click', () => {
        const currentCard = materialControlCards.get(button);
        const material = {frame,card:currentCard,doc,section,trigger,button,title:materialTitle(currentCard,section)};
        if (!materialIsCurrent(material)) return;
        if (actions.matches(':popover-open')) actions.hidePopover();
        actions.parentElement.open = false;
        if (focused?.material?.card === currentCard) leaveFocus();
        else {
          focused = {panel,material};
          sync();
        }
      });
      actions.append(button);
    }

    function mount() {
      const doc = frame.contentDocument;
      const section = frame.dataset.lessonSection;
      if (doc !== observedDoc) {
        contentObserver.disconnect();
        observedDoc = doc;
        if (doc?.body) contentObserver.observe(doc.body,{childList:true,subtree:true});
      }
      if (focused?.material && !materialIsCurrent(focused.material)) schedule();
      if (!materialSections[section] || !doc?.body) return;

      if (section === 'summary') {
        const overview = doc.getElementById('student-lesson-summary');
        const card = overview?.querySelector('.section-question-card') || overview;
        const actions = card?.querySelector('.heading-controls-panel');
        if (actions) install(actions,card,section,doc);
        return;
      }

      for (const actions of doc.querySelectorAll('.heading-controls-panel')) {
        if (actions.closest('details.teacher-answers')) continue;
        const owner = actions.closest(questionCards + ',' + lessonCards);
        if (!owner) continue;
        const card = owner.matches(questionCards) ? owner : owner.querySelector(questionCards) || owner;
        install(actions,card,section,doc);
      }
    }

    frame.addEventListener('load',mount);
    new MutationObserver(mount).observe(frame,{attributes:true,attributeFilter:['data-lesson-section']});
    mount();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',connectMaterialFocusControls,{once:true});
  else connectMaterialFocusControls();

  const trackedPanels = focusPanels + ',' + printSelector + ',dialog,[data-nexus-focus-window]';
  new MutationObserver(records => {
    if (records.some(({target,addedNodes,removedNodes,type}) => type === 'attributes'
      ? target.matches(trackedPanels) || target === focused?.panel
      : [...addedNodes,...removedNodes].some(node => node.nodeType === 1 &&
        (node.matches(trackedPanels) || node.querySelector(trackedPanels) ||
          (target.closest?.(focusPanels) && node.matches('header,form,[class*="header"],[class*="titlebar"]')))))) schedule();
  }).observe(document.body,{subtree:true,childList:true,attributes:true,
    attributeFilter:['hidden','open','data-popout-placement','data-lesson-dock','data-pane3-calculator',
      'data-regents-screen','data-equation-maximized','data-image-expanded','data-visual-expanded','data-lesson-popout-expanded']});
  schedule();
})();
