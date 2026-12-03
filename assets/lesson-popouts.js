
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

