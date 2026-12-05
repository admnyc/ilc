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
      <p>${objective}</p>
    </header>
    <div class="map-growth-columns">
      <section aria-labelledby="map-growth-login-title">
        <h2 id="map-growth-login-title">Student login instructions</h2>
        <ol>
          <li>Open the NWEA Secure Testing app or follow your teacher’s directions to use the browser.</li>
          <li>Enter the session name and password your teacher displays.</li>
          <li>Choose your own name and wait for your teacher to confirm.</li>
          <li>Select <strong>Start Test</strong> when prompted.</li>
        </ol>
        <p><a class="map-growth-primary" href="https://test.mapnwea.org/" target="_blank" rel="noopener">Open Student Testing ↗</a></p>
      </section>
      <section aria-labelledby="map-growth-dates-title">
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
      </section>
    </div>
    <nav aria-label="MAP Growth resources">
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

  let wasActive = false;
  function render() {
    const currentMode = mode.get().mode;
    const active = currentMode === 'map-growth';
    page.hidden = !active;
    if (active || (wasActive && currentMode !== 'assessment')) {
      window.nexusRefreshLessonObjective();
    }
    wasActive = active;
  }

  window.addEventListener('nexus-mode-change', render);
  render();
})();
