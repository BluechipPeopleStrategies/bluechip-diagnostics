/* Load the inquiry widget on public marketing hosts. */
(function () {
  if (!['www.bluechip-people-strategies.com', 'bluechip-people-strategies.com'].includes(location.hostname)) return;
  const script = document.createElement('script');
  script.src = 'https://check.bluechip-people-strategies.com/widget.js';
  script.defer = true;
  document.head.append(script);
})();
