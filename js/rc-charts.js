/* Recall - charts: year heatmap, forecast, rating distribution. Hand-made SVG. */
(function (root) {
  'use strict';
  var RC = root.RC;
  var h = RC.h;

  function level(reviews) {
    if (!reviews) { return 0; }
    if (reviews < 5) { return 1; }
    if (reviews < 15) { return 2; }
    if (reviews < 30) { return 3; }
    return 4;
  }

  function isoDay(d) { return d.toISOString().slice(0, 10); }

  /** Builds the 53 x 7 grid, oldest first, aligned so that columns are weeks (Monday top). */
  function grid(days, todayStr) {
    var byDay = {};
    (days || []).forEach(function (d) { byDay[d.day] = d.reviews; });
    var today = todayStr ? new Date(todayStr + 'T12:00:00Z') : new Date();
    var end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    var start = new Date(end.getTime() - 364 * 86400000);
    var shift = (start.getUTCDay() + 6) % 7;
    start = new Date(start.getTime() - shift * 86400000);
    var cells = [];
    for (var i = 0; i < 371; i++) {
      var d = new Date(start.getTime() + i * 86400000);
      var key = isoDay(d);
      cells.push({ day: key, reviews: byDay[key] || 0, level: level(byDay[key] || 0), future: d > end });
    }
    return cells;
  }

  function heatmap(days, todayStr) {
    var cells = grid(days, todayStr);
    var cell = 11, gap = 3, top = 18;
    var cols = Math.ceil(cells.length / 7);
    var width = cols * (cell + gap) + 30;
    var height = top + 7 * (cell + gap);
    var svg = h('svg', { class: 'rc-heat', viewBox: '0 0 ' + width + ' ' + height, role: 'img', 'aria-label': RC.t('heatmap') });
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var lastMonth = -1;
    cells.forEach(function (c, i) {
      var col = Math.floor(i / 7), row = i % 7;
      var d = new Date(c.day + 'T12:00:00Z');
      if (row === 0 && d.getUTCMonth() !== lastMonth) {
        lastMonth = d.getUTCMonth();
        svg.appendChild(h('text', { x: 30 + col * (cell + gap), y: 11, class: 'rc-heat-m', text: months[lastMonth] }));
      }
      var rect = h('rect', {
        x: 30 + col * (cell + gap), y: top + row * (cell + gap), width: cell, height: cell, rx: 2,
        class: 'rc-heat-c rc-heat-l' + c.level + (c.future ? ' rc-heat-future' : '')
      });
      rect.appendChild(h('title', { text: c.day + ' · ' + c.reviews + ' ' + RC.t('reviews') }));
      svg.appendChild(rect);
    });
    return svg;
  }

  function bars(forecast, width) {
    width = width || 640;
    var entries = Object.keys(forecast || {}).sort().map(function (k) { return { day: k, n: forecast[k] }; });
    var max = 1;
    entries.forEach(function (e) { if (e.n > max) { max = e.n; } });
    var height = 120;
    var bw = entries.length ? width / entries.length : width;
    var svg = h('svg', { class: 'rc-bars', viewBox: '0 0 ' + width + ' ' + height, preserveAspectRatio: 'none', role: 'img', 'aria-label': RC.t('forecast') });
    entries.forEach(function (e, i) {
      var hgt = Math.max(2, (e.n / max) * (height - 24));
      var bar = h('rect', { x: i * bw + 1, y: height - hgt - 14, width: Math.max(1, bw - 2), height: hgt, rx: 2, class: 'rc-bar' });
      bar.appendChild(h('title', { text: e.day + ' · ' + e.n }));
      svg.appendChild(bar);
    });
    svg.appendChild(h('line', { x1: 0, y1: height - 14, x2: width, y2: height - 14, class: 'rc-axis' }));
    return svg;
  }

  function ratings(byRating) {
    var labels = [RC.t('again'), RC.t('hard'), RC.t('good'), RC.t('easy')];
    var classes = ['again', 'hard', 'good', 'easy'];
    var total = 0;
    (byRating || []).forEach(function (n) { total += n; });
    var host = h('div', { class: 'rc-ratinglist' });
    (byRating || [0, 0, 0, 0]).forEach(function (n, i) {
      var share = total ? n / total : 0;
      host.appendChild(h('div', { class: 'rc-rating rc-rating-' + classes[i] },
        h('span', { class: 'rc-rating-l', text: labels[i] }),
        h('span', { class: 'rc-rating-bar' }, h('i', { style: { width: Math.round(share * 100) + '%' } })),
        h('b', { text: RC.fmt(n) })
      ));
    });
    return host;
  }

  root.RC_CHARTS = { heatmap: heatmap, bars: bars, ratings: ratings, grid: grid, level: level };
})(typeof window !== 'undefined' ? window : globalThis);
