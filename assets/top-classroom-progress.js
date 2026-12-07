(() => {
  const body = document.body;
  body.dataset.progressPosition = 'top';
  try {
    localStorage.setItem('nexus-progress-position', 'top');
    const key = 'nexus-top-classroom-default-v1';
    if (localStorage.getItem(key) !== 'true') {
      localStorage.setItem('nexus-lesson-display-v1', 'full');
      localStorage.setItem(key, 'true');
      if (body.dataset.lessonDisplay === 'lesson') location.reload();
    }
  } catch {}
  const style = document.createElement('style');
  style.textContent = `
    #lesson-progress-left {display:none!important}
    html body #objective-phase-progress#objective-phase-progress#objective-phase-progress#objective-phase-progress {
      display:grid!important;visibility:visible!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;
    }
    html body #objective-phase-progress#objective-phase-progress#objective-phase-progress#objective-phase-progress:has(>.lesson-starts-in:not([hidden])) {
      grid-template-columns:88px repeat(4,minmax(0,1fr))!important;
    }
    html body #objective-phase-progress#objective-phase-progress#objective-phase-progress#objective-phase-progress:has(>.school-passing-time:not([hidden])) {
      grid-template-columns:repeat(4,minmax(0,1fr)) 88px!important;
    }
    html body #objective-phase-progress#objective-phase-progress#objective-phase-progress#objective-phase-progress:has(>.lesson-starts-in:not([hidden])):has(>.school-passing-time:not([hidden])) {
      grid-template-columns:88px repeat(4,minmax(0,1fr)) 88px!important;
    }
    html body #objective-phase-progress#objective-phase-progress#objective-phase-progress#objective-phase-progress > .objective-phase-segment {
      display:flex!important;visibility:visible!important;grid-column:auto!important;grid-row:1!important;width:auto!important;min-width:0!important;
    }
    html body #objective-phase-progress#objective-phase-progress#objective-phase-progress#objective-phase-progress > :is(.phase-switch-select,.phase-switch-chevron) {
      display:none!important;
    }
  `;
  document.head.append(style);
})();
