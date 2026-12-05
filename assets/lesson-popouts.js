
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
  const preference = 'k478-focus-popouts-v1';
  const printSelector = '#nexus-print-center';
  const panels = 'dialog:not(#materials-dialog),[role="dialog"]:not(#materials-dialog),' +
    '[data-nexus-floating]:not(#materials-dialog),[data-floating-controls]:not(#materials-dialog),.web-tool-panel,.nexus-illustrated-visual,' +
    '.classroom-image-zoom,.nexus-solution-popout,.lesson-graph-review,.zoom-surface,.nysed-independent-reference,' +
    '#lesson-title-popout,#lesson-standard-popout,#instructional-routines-popout,#objective-vocabulary-panel,' +
    '#passage-animation-panel,#box-construction-animation,#enlarged-selection-panel,#lesson-reference-pane,' +
    '#nysed-regents-resources,#nysed-reference-popout,#classroom-forecast,#learning-check-prompts,' +
    '#chalkboard-panel,#read-aloud-panel,#local-attendance-pane,#lesson-picker-preview,#lesson-lab-panel,' +
    '#nexus-animated-visual-panel,#browser-tool-pane,#mathematician-panel,#spectrum-news-column-two';
  const fullscreen = '[data-regents-screen],[data-equation-maximized],[data-image-expanded],' +
    '[data-visual-expanded],.illustrated-fullscreen,[data-lesson-popout-expanded]';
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
    .nexus-focus-heading button {flex:none;min-width:36px;min-height:36px;font-size:22px;cursor:pointer}
    html body #nexus-print-center .nexus-focus-heading h2 {margin:0!important}
  `;
  document.head.append(style);

  let enabled = false;
  try { enabled = localStorage.getItem(preference) === 'true'; } catch {}
  let previous = new Set();
  let opened = [];
  let active;
  let queued = false;
  let returnFocus;
  const madeInert = new Set();

  function nativeModal(panel) {
    return panel.matches(':modal');
  }

  function visible(panel) {
    if (panel.hidden || (panel.tagName === 'DIALOG' && !panel.open)) return false;
    const rect = panel.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && getComputedStyle(panel).visibility === 'visible';
  }

  function installSetting() {
    const settings = document.getElementById('classroom-settings-panel');
    if (!settings?.open || settings.querySelector('.classroom-teacher-sign-in-input,#nexus-focus-popouts')) return;
    const label = document.createElement('label');
    label.className = 'classroom-setting-field';
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.id = 'nexus-focus-popouts';
    check.checked = enabled;
    check.addEventListener('change', () => setEnabled(check.checked));
    label.append(check, ' Focus mode for popouts');
    settings.querySelector('header')?.after(label);
  }

  function setEnabled(value) {
    enabled = value;
    try { localStorage.setItem(preference, String(enabled)); } catch {}
    opened = [];
    previous = new Set([...document.querySelectorAll(panels)].filter(visible));
    schedule();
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
    const x = Math.max(inset, Math.min(left, innerWidth - rect.width - inset));
    const y = Math.max(inset, Math.min(top, innerHeight - rect.height - inset));
    apply(state, {position:'fixed',left:x+'px',top:y+'px',right:'auto',bottom:'auto',margin:'0',transform:'none'});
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
    const header = panel.querySelector(':scope>header,:scope>.web-tool-header,:scope>.calculator-header,' +
      ':scope>.student-tools-bar,:scope>.standard-handle,:scope>.objective-vocabulary-header,' +
      ':scope>.lesson-popout-titlebar,:scope>.vocabulary-dialog-header,:scope>.equation-card-heading,' +
      ':scope>.zoom-surface>.zoom-controls,:scope>.framing-dialog-card>.framing-dialog-top,:scope>.chalk-tools');
    state.closer = [...panel.querySelectorAll('button,[data-close]')].find(button =>
      button.matches('[data-close]') || /^close\b/i.test(button.getAttribute('aria-label') || button.title) ||
      /^(close|×|✕)$/i.test(button.textContent.trim()));
    if (header && header.getClientRects().length && state.closer && header.contains(state.closer)) return header;
    const bar = document.createElement('header');
    bar.className = 'nexus-focus-heading';
    const heading = panel.matches(printSelector) ? panel.querySelector(':scope>h2') : null;
    if (heading) {
      state.originalHeading = heading;
      state.headingAnchor = heading.nextSibling;
      bar.append(heading);
    } else {
      const label = document.createElement('strong');
      label.textContent = panel.getAttribute('aria-label') ||
        document.getElementById(panel.getAttribute('aria-labelledby'))?.textContent.trim() ||
        header?.querySelector('h2,h3,strong,span')?.textContent.trim() ||
        panel.querySelector('h2,h3')?.textContent.trim() || 'Popout';
      bar.append(label);
    }
    const dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.textContent = '×';
    dismiss.setAttribute('aria-label','Close popout');
    dismiss.addEventListener('click', () => close(state));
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
    const state = {panel,native:nativeModal(panel),geometry:new Map(),drag:null};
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
      const width = Math.min(innerWidth-16,Math.max(Math.min(850,initial.width),Math.min(560,innerWidth*.82)));
      const height = Math.min(innerHeight-16,Math.max(180,Math.min(innerHeight*.88,initial.height+32)));
      apply(state,{
        'box-sizing':'border-box',
        display:display === 'inline' ? 'block' : display,
        overflow:['flex','grid'].includes(display) && panel.querySelector('iframe') ? overflow : 'auto',
        width:width+'px',height:height+'px','max-width':'calc(100vw - 16px)','max-height':'calc(100dvh - 16px)',
        'min-width':'0','min-height':'0','z-index':'2147483647'
      });
      position(state,(innerWidth-width)/2,(innerHeight-height)/2);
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
    installSetting();
    const current = new Set([...document.querySelectorAll(enabled ? panels : printSelector)].filter(visible));
    opened = opened.filter(panel => current.has(panel));
    for (const panel of current) {
      if (!previous.has(panel) || panel.matches(printSelector) && !opened.includes(panel)) opened.push(panel);
    }
    previous = current;
    const native = [...document.querySelectorAll('dialog:modal')].at(-1);
    const target = native ? (enabled || native.matches(printSelector) ? native : null)
      : opened.findLast(panel => !panel.matches(fullscreen));
    if (active?.panel === target) {
      if (active) lockBackground(active);
      return;
    }
    const restoreFocus = Boolean(active);
    if (!active && target) returnFocus = document.activeElement;
    deactivate();
    if (target) activate(target);
    else if (restoreFocus && !native && returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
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
  document.addEventListener('keydown',event => {
    if (!active || active.native || event.key !== 'Escape' || event.defaultPrevented ||
        active.panel.querySelector(':popover-open')) return;
    event.preventDefault();
    event.stopPropagation();
    close(active);
  });
  window.addEventListener('resize',() => {
    if (!active?.geometry.has('left')) return;
    const bounds = active.panel.getBoundingClientRect();
    position(active,bounds.left,bounds.top);
  });
  document.addEventListener('toggle',schedule,true);
  document.addEventListener('fullscreenchange',schedule);
  new MutationObserver(records => {
    if (records.some(({target,addedNodes,removedNodes,type}) => type === 'attributes'
      ? target.matches(panels)
      : target.id === 'classroom-settings-panel' ||
        [...addedNodes,...removedNodes].some(node => node.nodeType === 1 && (node.matches(panels) || node.querySelector(panels))))) schedule();
  }).observe(document.body,{subtree:true,childList:true,attributes:true,
    attributeFilter:['hidden','open','class','data-nexus-floating','data-floating-controls','data-regents-screen','data-equation-maximized',
      'data-image-expanded','data-visual-expanded','data-lesson-popout-expanded']});
  // Panels already visible at load belong to the underlying lesson layout.
  if (enabled) previous = new Set([...document.querySelectorAll(panels)].filter(visible));
  schedule();
})();
