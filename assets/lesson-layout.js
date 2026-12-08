(() => {
  const body = document.body;
  body.classList.add('lesson-flow-collapsed');
  new MutationObserver(() => {
    if (!body.classList.contains('lesson-flow-collapsed')) body.classList.add('lesson-flow-collapsed');
  }).observe(body,{attributes:true,attributeFilter:['class']});
  window.dispatchEvent(new Event('resize'));
})();
