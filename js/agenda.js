// Loads The Feminist Library's upcoming events from Radar (radar.squat.net) into #radar_events.
// Radar's server is often slow or fails on the first request, so this waits a while,
// tries again a few times, and only then shows a link to Radar instead.
(function () {
  var GROUP_ID = '547654';
  var RADAR_PAGE = 'https://radar.squat.net/en/amsterdam/feminist-library/events';
  var API = 'https://radar.squat.net/api/1.2/search/events.json' +
    '?facets[group][]=' + GROUP_ID +
    '&fields=title,date_time,category,event_status,url&limit=10&language=en';
  var TIMEOUT_MS = 12000;        // give up on one try after 12 seconds
  var RETRY_DELAYS = [1500, 4000, 8000]; // then try again after these pauses

  var box = document.getElementById('radar_events');
  if (!box) return;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function day(d) {
    return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/Amsterdam' });
  }
  function time(d) {
    return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' });
  }

  function render(result) {
    var events = [];
    for (var k in result) if (Object.prototype.hasOwnProperty.call(result, k)) events.push(result[k]);
    events = events.filter(function (e) { return e.date_time && e.date_time[0]; });
    events.sort(function (a, b) { return a.date_time[0].value - b.date_time[0].value; });

    if (!events.length) {
      box.innerHTML = '<p class="radar-fallback">No upcoming events are listed right now. ' +
        '<a href="' + RADAR_PAGE + '" target="_blank" rel="noopener">Check Radar ↗</a></p>';
      return;
    }

    box.innerHTML = events.map(function (e) {
      var dt = e.date_time[0];
      var start = new Date(dt.time_start), end = dt.time_end && dt.time_end !== dt.time_start ? new Date(dt.time_end) : null;
      var when = day(start) + ', ' + time(start);
      if (end) when += ' – ' + (day(end) !== day(start) ? day(end) + ', ' : '') + time(end);
      var cats = (e.category || []).map(function (c) { return c.name; }).join(', ');
      var cancelled = e.event_status === 'cancelled';
      return '<article class="radar-event' + (cancelled ? ' is-cancelled' : '') + '">' +
        '<h1><a href="' + esc(e.url) + '" target="_blank" rel="noopener">' + (cancelled ? 'Cancelled: ' : '') + esc(e.title) + '</a></h1>' +
        '<p class="date">' + esc(when) + '</p>' +
        (cats ? '<p class="categories">' + esc(cats) + '</p>' : '') +
        '</article>';
    }).join('');
  }

  function fail() {
    box.innerHTML = '<p class="radar-fallback">Our upcoming events couldn’t be loaded right now. ' +
      '<a href="' + RADAR_PAGE + '" target="_blank" rel="noopener">See them on Radar ↗</a></p>';
  }

  function attempt(n) {
    var xhr = new XMLHttpRequest();
    var done = false;
    function retry() {
      if (done) return; done = true;
      if (n < RETRY_DELAYS.length) setTimeout(function () { attempt(n + 1); }, RETRY_DELAYS[n]);
      else fail();
    }
    xhr.open('GET', API, true);
    xhr.timeout = TIMEOUT_MS;
    xhr.onload = function () {
      if (xhr.status !== 200) return retry();
      try {
        var data = JSON.parse(xhr.responseText);
        done = true;
        render(data.result || {});
      } catch (err) { retry(); }
    };
    xhr.onerror = retry;
    xhr.ontimeout = retry;
    xhr.send();
  }

  box.innerHTML = '<p class="radar-loading">Loading our upcoming events…</p>';
  attempt(0);
})();
