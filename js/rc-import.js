/* Recall — import: CSV/TSV and Anki .apkg, with a small progress/result dialog.
 * Uploads as multipart to /api/import/csv or /api/import/anki.
 */
(function (root) {
  'use strict';
  var RC = root.RC, h = RC.h, t = RC.t;

  function target() {
    return (root.OC && root.OC.getRootPath ? root.OC.getRootPath() : '') + '/index.php/apps/recall';
  }

  function upload(path, formData) {
    return fetch(target() + path, {
      method: 'POST',
      headers: { requesttoken: (root.OC && root.OC.requestToken) || '', Accept: 'application/json' },
      body: formData,
      credentials: 'same-origin'
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (!r.ok) {
          var err = new Error(data.error || ('HTTP ' + r.status));
          err.status = r.status;
          throw err;
        }
        return data;
      });
    });
  }

  function open(deck, onDone) {
    var file = null;
    var busy = false;
    var wrap = h('div', { class: 'rc-modal-wrap', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('import_csv') });
    var close = function () {
      if (wrap.parentNode) { wrap.parentNode.removeChild(wrap); }
      document.removeEventListener('keydown', onKey);
    };
    var onKey = function (e) { if (e.key === 'Escape' && !busy) { close(); } };

    var input = h('input', { type: 'file', accept: '.csv,.tsv,.txt,.apkg,text/csv,text/tab-separated-values', class: 'rc-file', id: 'rc-import-file' });
    var drop = h('label', { class: 'rc-import-drop', for: 'rc-import-file' },
      RC.icon('upload', 30),
      h('b', { text: t('csv_file') }),
      h('span', { class: 'rc-muted', text: 'CSV, TSV, .apkg' })
    );
    var fileName = h('p', { class: 'rc-muted rc-import-name', text: t('nothing_here') });
    var title = deck ? null : h('input', { class: 'rc-input', placeholder: t('title_placeholder'), 'aria-label': t('title') });
    var status = h('div', { class: 'rc-import-status', 'aria-live': 'polite' });
    var submitBtn = h('button', { class: 'rc-btn rc-btn-primary', type: 'button' }, t('import_csv'));

    input.addEventListener('change', function () {
      file = input.files && input.files[0] ? input.files[0] : null;
      fileName.textContent = file ? file.name + ' · ' + Math.max(1, Math.round(file.size / 1024)) + ' KB' : t('nothing_here');
      if (file && !title) {
        // keep the deck name for the report
      }
    });
    drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('is-over'); });
    drop.addEventListener('dragleave', function () { drop.classList.remove('is-over'); });
    drop.addEventListener('drop', function (e) {
      e.preventDefault();
      drop.classList.remove('is-over');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        file = e.dataTransfer.files[0];
        fileName.textContent = file.name;
      }
    });

    var submit = function () {
      if (!file || busy) {
        if (!file) { RC.toast(t('csv_file'), 'warn'); }
        return;
      }
      busy = true;
      submitBtn.disabled = true;
      status.innerHTML = '';
      status.appendChild(h('div', { class: 'rc-import-progress' }, h('i'), h('span', { text: t('importing') })));
      var kind = /\.apkg$/i.test(file.name) ? 'anki' : 'csv';
      var fd = new FormData();
      fd.append('file', file);
      if (deck) {
        fd.append('deckId', String(deck.id));
      } else if (title && title.value.trim() !== '') {
        fd.append('title', title.value.trim());
      }
      upload('/api/import/' + kind, fd).then(function (res) {
        busy = false;
        submitBtn.disabled = false;
        status.innerHTML = '';
        status.appendChild(h('div', { class: 'rc-import-done' },
          h('div', { class: 'rc-import-done-ico' }, RC.icon('check', 22)),
          h('b', { text: t('import_done') }),
          h('p', { text: t('imported_n', { n: res.imported }) + ' · ' + t('skipped_n', { n: res.skipped }) }),
          h('button', { class: 'rc-btn rc-btn-primary', type: 'button', onclick: function () { close(); if (onDone) { onDone(res); } } }, t('open'))
        ));
      }).catch(function (e) {
        busy = false;
        submitBtn.disabled = false;
        status.innerHTML = '';
        status.appendChild(h('p', { class: 'rc-import-error', text: t('error') + ': ' + e.message }));
      });
    };
    submitBtn.addEventListener('click', submit);
    input.addEventListener('change', function () { if (file) { submitBtn.disabled = false; } });

    var body = h('div', { class: 'rc-form rc-import' },
      deck ? h('p', { class: 'rc-muted', text: deck.title }) : h('label', { class: 'rc-field' }, h('span', { class: 'rc-field-l', text: t('create_deck') }), title),
      drop, input, fileName,
      h('p', { class: 'rc-muted rc-import-hint', text: t('csv_hint') }),
      status
    );
    var box = h('div', { class: 'rc-modal' },
      h('div', { class: 'rc-modal-head' }, h('h2', { text: t('import_csv') }),
        h('button', { class: 'rc-icon-btn', type: 'button', 'aria-label': t('close'), onclick: close }, RC.icon('close'))),
      h('div', { class: 'rc-modal-body' }, body),
      h('div', { class: 'rc-modal-foot' },
        h('button', { class: 'rc-btn rc-btn-ghost', type: 'button', onclick: close }, t('cancel')),
        submitBtn)
    );
    wrap.appendChild(box);
    wrap.addEventListener('click', function (e) { if (e.target === wrap && !busy) { close(); } });
    document.body.appendChild(wrap);
    document.addEventListener('keydown', onKey);
    setTimeout(function () { input.focus(); }, 30);
  }

  root.RC_IMPORT = { open: open };
})(typeof window !== 'undefined' ? window : globalThis);
