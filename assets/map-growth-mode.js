(() => {
  const mode = window.nexusModeAPI;
  const viewport = document.getElementById('material-content-viewport');
  if (!mode || !viewport) return;

  const objective = 'By the end of class, students will complete the assigned MAP Growth assessment.';
  window.nexusMapGrowthObjective = () => objective;

  const page = document.createElement('section');
  page.id = 'nexus-map-growth';
  page.setAttribute('aria-labelledby', 'nexus-map-growth-title');
  page.hidden = true;
  page.innerHTML = `
    <header class="map-growth-heading">
      <h1 id="nexus-map-growth-title">MAP Growth Assessment</h1>
    </header>
    <div class="map-growth-columns">
      <section aria-label="MAP Growth student instructions">
        <div class="map-growth-tabs" role="tablist" aria-label="MAP Growth student instructions">
          <button type="button" id="map-growth-login-tab" role="tab" aria-selected="true" aria-controls="map-growth-login">Student Login Instructions</button>
          <button type="button" id="map-growth-visual-tab" role="tab" aria-selected="false" aria-controls="map-growth-visual" tabindex="-1">Visual Instructions</button>
        </div>
        <div id="map-growth-login" role="tabpanel" aria-labelledby="map-growth-login-tab" tabindex="0">
          <ol class="map-growth-written-steps">
            <li>Open the NWEA Secure Testing app or follow your teacher’s directions to use the browser.</li>
            <li>Enter the session name and password your teacher displays.</li>
            <li>Choose your own name and wait for your teacher to confirm.</li>
            <li>Select <strong>Start Test</strong> when prompted.</li>
          </ol>
          <a class="map-growth-student-link" href="https://test.mapnwea.org/" target="_blank" rel="noopener">Open Student Testing ↗</a>
        </div>
        <div id="map-growth-visual" role="tabpanel" aria-labelledby="map-growth-visual-tab" tabindex="0" hidden>
          <table class="map-growth-steps" aria-labelledby="map-growth-visual-tab">
            <thead><tr><th scope="col">Step</th><th scope="col">On your school laptop</th></tr></thead>
            <tbody>
              <tr><th scope="row">1</th><td>
                <div class="map-growth-launch-step">
                  <span>At sign-in, choose <strong>Apps</strong> → <strong>NWEA Secure Testing</strong>.</span>
                  <span class="map-growth-laptop-photo">
                    <img src="./assets/map-growth-school-laptop.webp" width="972" height="475" alt="School laptop sign-in screen showing Apps and NWEA Secure Testing.">
                  </span>
                </div>
              </td></tr>
              <tr><th scope="row">2</th><td>Enter the <strong>Session Name</strong> and <strong>Passcode</strong> shown on the board.</td></tr>
              <tr><th scope="row">3</th><td>Choose <strong>your own name</strong>.</td></tr>
              <tr><th scope="row">4</th><td>
                Select the test your teacher assigns:
                <ul class="map-growth-test-options" aria-label="Assigned test options">
                  <li>Growth: Algebra I NY 2017</li>
                  <li>Growth: Spanish Math 6+ NY 2017</li>
                </ul>
              </td></tr>
              <tr><th scope="row">5</th><td>Wait for your teacher to confirm, then select <strong>Start Test</strong>.</td></tr>
            </tbody>
          </table>
        </div>
      </section>
      <section class="map-growth-reference">
        <div class="map-growth-tabs" role="tablist" aria-label="MAP Growth testing information">
          <button type="button" id="map-growth-session-tab" role="tab" aria-selected="true" aria-controls="map-growth-session">Session Details</button>
          <button type="button" id="map-growth-dates-tab" role="tab" aria-selected="false" aria-controls="map-growth-dates" tabindex="-1">Testing Windows</button>
        </div>
        <div id="map-growth-dates" role="tabpanel" aria-labelledby="map-growth-dates-tab" tabindex="0" hidden>
          <h2 id="map-growth-dates-title">2026–27 administration windows</h2>
          <p>Complete make-up testing by the final day of each window.</p>
          <table aria-labelledby="map-growth-dates-title">
            <thead><tr><th scope="col">Window</th><th scope="col">Dates</th></tr></thead>
            <tbody>
              <tr><th scope="row">Beginning of Year (BOY)</th><td><time datetime="2026-09-10">Sep 10</time> – <time datetime="2026-10-23">Oct 23, 2026</time></td></tr>
              <tr><th scope="row">Middle of Year (MOY)</th><td><time datetime="2027-01-04">Jan 4</time> – <time datetime="2027-02-12">Feb 12, 2027</time></td></tr>
              <tr><th scope="row">End of Year (EOY)</th><td><time datetime="2027-05-03">May 3</time> – <time datetime="2027-06-11">Jun 11, 2027</time></td></tr>
            </tbody>
          </table>
          <p class="map-growth-source">Dates from the <a href="https://www.nwea.org/uploads/NYC_MAPAdminOpsGuide-AOG_NWEA_Guide.pdf#page=7" target="_blank" rel="noopener">NYCPS MAP Growth guide ↗</a></p>
        </div>
        <div id="map-growth-session" role="tabpanel" aria-labelledby="map-growth-session-tab">
          <form class="map-growth-session-fields">
            <label>Period <input type="text" name="period" placeholder="Period 4" autocomplete="off"></label>
            <label>Course <input type="text" name="course" autocomplete="off"></label>
            <label>Session Name <input type="text" name="session-name" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
            <label>Passcode <input type="text" name="session-password" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
            <div class="map-growth-session-actions">
              <button type="submit">Save Session Details</button>
              <span role="status"></span>
            </div>
          </form>
        </div>
      </section>
    </div>
    <nav aria-label="MAP Growth resources">
      <a class="map-growth-visual-student-link" href="https://test.mapnwea.org/" target="_blank" rel="noopener">Open Student Testing ↗</a>
      <a href="https://nyc-admin.mapnwea.org/" target="_blank" rel="noopener">NYCPS proctor sign-in ↗</a>
      <a href="https://www.k478.org/more/map-growth" target="_blank" rel="noopener">Brooklyn Nexus login resources ↗</a>
      <a href="https://infohub.nyced.org/nycps-topics/performance-assessment/periodic-assessment/map-growth" target="_blank" rel="noopener">NYCPS InfoHub ↗</a>
      <button type="button" data-map-display-settings>Display settings</button>
    </nav>
  `;
  viewport.append(page);
  page.querySelector('[data-map-display-settings]').addEventListener('click', () => {
    document.getElementById('classroom-settings-toggle')?.click();
  });

  const form = page.querySelector('.map-growth-session-fields');
  const inputs = [...form.querySelectorAll('input')];
  const course = form.elements.namedItem('course');
  const status = form.querySelector('[role="status"]');
  const storageKey = 'nexus-map-growth-session-details-v1';

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    for (const input of inputs) {
      if (typeof saved?.[input.name] === 'string') input.value = saved[input.name];
    }
    if (typeof saved?.course === 'string') course.dataset.edited = 'true';
  } catch {}

  form.addEventListener('submit', event => {
    event.preventDefault();
    try {
      const values = Object.fromEntries(inputs.map(input => [input.name, input.value]));
      localStorage.setItem(storageKey, JSON.stringify(values));
      course.dataset.edited = 'true';
      status.textContent = 'Saved in this browser.';
    } catch {
      status.textContent = 'Could not save in this browser.';
    }
  });
  form.addEventListener('input', () => { status.textContent = ''; });

  function syncDefaultCourse() {
    if (course.dataset.edited !== 'true') {
      course.value = document.getElementById('course-select')?.value || '';
    }
  }

  course.addEventListener('input', () => { course.dataset.edited = 'true'; });
  for (const tablist of page.querySelectorAll('[role="tablist"]')) {
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    const selectTab = selected => {
      for (const tab of tabs) {
        const active = tab === selected;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
      }
      if (selected.id === 'map-growth-session-tab') syncDefaultCourse();
    };
    for (const tab of tabs) {
      tab.addEventListener('click', () => selectTab(tab));
      tab.addEventListener('keydown', event => {
        const index = tabs.indexOf(tab);
        const next = {
          ArrowLeft: (index + tabs.length - 1) % tabs.length,
          ArrowRight: (index + 1) % tabs.length,
          Home: 0,
          End: tabs.length - 1
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        selectTab(tabs[next]);
        tabs[next].focus();
      });
    }
  }

  let wasActive = false;
  function render() {
    const currentMode = mode.get().mode;
    const active = currentMode === 'map-growth';
    page.hidden = !active;
    if (active && !wasActive) syncDefaultCourse();
    if (active || (wasActive && currentMode !== 'assessment')) {
      window.nexusRefreshLessonObjective();
    }
    wasActive = active;
  }

  window.addEventListener('nexus-mode-change', render);
  render();
})();
