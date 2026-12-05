/* Marketing bridges keep the original campaign behavior and a normal link. */
(function () {
  const link = document.querySelector('[data-marketing-bridge]');
  if (!link || window.top !== window) return;

  const destination = new URL(link.href);
  if (link.hasAttribute('data-forward-campaign')) {
    const campaign = location.search.slice(1).split('&')
      .filter((parameter) => /^utm_[a-z]+=[\w.%-]{1,80}$/.test(parameter)).join('&');
    if (campaign) destination.search = campaign;
    link.href = destination.href;
    location.replace(link.href);
    return;
  }

  const continueToDestination = () => location.replace(link.href);
  const fallback = setTimeout(continueToDestination, 2500);
  window.addEventListener('load', () => {
    clearTimeout(fallback);
    setTimeout(continueToDestination, 500);
  }, { once: true });
})();
