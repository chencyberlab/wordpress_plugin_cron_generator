(function () {
    'use strict';

    var DOW_NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    var DOW_SHORT = ['SUN','MON','TUE','WED','THU','FRI','SAT'];
    var MON_NAMES = ['','January','February','March','April','May','June','July','August','September','October','November','December'];
    var MON_SHORT = ['','JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];

    var FIELD_RANGES_6 = {
        s:   [0, 59],
        m:   [0, 59],
        h:   [0, 23],
        dom: [1, 31],
        mon: [1, 12],
        dow: [0, 6],
        y:   [1970, 2099]
    };

    var FIELD_LABELS = {
        s: 'second', m: 'minute', h: 'hour',
        dom: 'day-of-month', mon: 'month', dow: 'day-of-week', y: 'year'
    };

    function $(sel, root) { return (root || document).querySelector(sel); }
    function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

    function init(root) {
        var fieldsMode = root.getAttribute('data-fields') === '5' ? 5 : 6;
        var darkPref = root.getAttribute('data-dark') || 'auto';

        setupDarkMode(root, darkPref);
        setupTabs(root);
        setupHelpPanels(root);

        if (root.querySelector('.ceg-generator')) {
            setupGenerator(root, fieldsMode);
        }
        if (root.querySelector('.ceg-parser')) {
            setupParser(root, fieldsMode);
        }
    }

    // ---------- Help popover ----------
    function setupHelpPanels(root) {
        $all('.ceg-help-btn', root).forEach(function (btn) {
            btn.addEventListener('click', function () {
                var panel = btn.closest('.ceg-format-bar').querySelector('.ceg-help-panel');
                if (!panel) return;
                var open = panel.hasAttribute('hidden') ? false : true;
                if (open) {
                    panel.setAttribute('hidden', '');
                    btn.setAttribute('aria-expanded', 'false');
                } else {
                    panel.removeAttribute('hidden');
                    btn.setAttribute('aria-expanded', 'true');
                }
            });
        });
    }

    // ---------- Dark mode ----------
    function setupDarkMode(root, pref) {
        var toggle = $('.ceg-dark-toggle', root);
        var stored = null;
        try { stored = localStorage.getItem('ceg-dark'); } catch (e) {}

        var dark;
        if (stored === '1') dark = true;
        else if (stored === '0') dark = false;
        else if (pref === 'on') dark = true;
        else if (pref === 'off') dark = false;
        else dark = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);

        applyDark(root, dark);
        if (toggle) {
            toggle.checked = dark;
            toggle.addEventListener('change', function () {
                applyDark(root, toggle.checked);
                try { localStorage.setItem('ceg-dark', toggle.checked ? '1' : '0'); } catch (e) {}
            });
        }
    }
    function applyDark(root, dark) {
        root.classList.toggle('ceg-dark', !!dark);
    }

    // ---------- Tabs ----------
    function setupTabs(root) {
        var tabs = $all('.ceg-tab', root);
        var panels = $all('.ceg-tab-panel', root);
        tabs.forEach(function (btn) {
            btn.addEventListener('click', function () {
                var name = btn.getAttribute('data-tab');
                tabs.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
                panels.forEach(function (p) {
                    p.classList.toggle('hidden', p.getAttribute('data-panel') !== name);
                });
            });
        });
    }

    // ---------- Generator ----------
    function setupGenerator(root, fieldsMode) {
        var state = { fieldsMode: fieldsMode };

        var genPanel = root.querySelector('.ceg-generator');

        function currentFields() {
            return state.fieldsMode === 6
                ? ['s', 'm', 'h', 'dom', 'mon', 'dow', 'y']
                : ['m', 'h', 'dom', 'mon', 'dow', 'y'];
        }

        var update = function () {
            var fields = currentFields();
            var parts = fields.map(function (slug) {
                return computeFieldPart(root, slug);
            });
            // Drop trailing year if still default "*"
            if (parts.length && parts[parts.length - 1] === '*') {
                parts.pop();
            }
            var expr = parts.join(' ');
            $('[data-output="expression"]', root).textContent = expr;
            $('[data-output="human"]', root).textContent = humanize(expr);
        };

        function applyFormat(newMode) {
            state.fieldsMode = newMode;
            var secTab = genPanel.querySelector('.ceg-tab-seconds');
            var secPanel = genPanel.querySelector('.ceg-panel-seconds');
            var isSix = newMode === 6;
            if (secTab) secTab.classList.toggle('hidden', !isSix);
            // If switching to 5-field and seconds tab was active, switch to minutes
            if (!isSix) {
                if (secPanel) secPanel.classList.add('hidden');
                var active = genPanel.querySelector('.ceg-tab.is-active');
                if (!active || active.classList.contains('ceg-tab-seconds')) {
                    var minTab = genPanel.querySelector('.ceg-tab[data-tab="minutes"]');
                    if (minTab) minTab.click();
                }
            }
            // Sync all format radios (there may be another toggle on parser panel)
            $all('.ceg-fmt-radio', root).forEach(function (r) {
                r.checked = (parseInt(r.value, 10) === newMode);
            });
            update();
        }

        // Format toggle inside the generator panel
        $all('.ceg-fmt-radio', genPanel).forEach(function (r) {
            r.addEventListener('change', function () {
                if (!r.checked) return;
                applyFormat(parseInt(r.value, 10) === 5 ? 5 : 6);
            });
        });

        // Bind inputs inside the generator (excluding format radios to avoid double-handling)
        $all('.ceg-generator input, .ceg-generator select', root).forEach(function (el) {
            if (el.classList.contains('ceg-fmt-radio')) return;
            el.addEventListener('input', update);
            el.addEventListener('change', update);
        });

        // Copy button
        var copyBtn = $('.ceg-copy-btn', root);
        if (copyBtn) {
            copyBtn.addEventListener('click', function () {
                var text = $('[data-output="expression"]', root).textContent;
                navigator.clipboard && navigator.clipboard.writeText(text);
                copyBtn.textContent = 'Copied!';
                setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1200);
            });
        }

        // Presets
        $all('.ceg-preset', root).forEach(function (btn) {
            btn.addEventListener('click', function () {
                applyPreset(root, btn.getAttribute('data-preset'), state.fieldsMode);
                update();
            });
        });

        // Reset
        var resetBtn = root.querySelector('[data-action="reset-generator"]');
        if (resetBtn) {
            resetBtn.addEventListener('click', function () {
                resetGenerator(root, state.fieldsMode);
                update();
                resetBtn.textContent = 'Reset!';
                setTimeout(function () { resetBtn.textContent = 'Reset'; }, 1000);
            });
        }

        // Apply initial format (ensures seconds tab visibility matches state)
        applyFormat(state.fieldsMode);
    }

    function resetGenerator(root, fieldsMode) {
        var slugs = fieldsMode === 6
            ? ['s', 'm', 'h', 'dom', 'mon', 'dow', 'y']
            : ['m', 'h', 'dom', 'mon', 'dow', 'y'];
        slugs.forEach(function (slug) {
            var fs = root.querySelector('.ceg-fieldset[data-field="' + slug + '"]');
            if (!fs) return;
            // Reset radio to "every"
            var every = fs.querySelector('input[name="mode-' + slug + '"][value="every"]');
            if (every) every.checked = true;
            // Reset numeric inputs to their min
            $all('.ceg-num', fs).forEach(function (n) {
                var min = n.getAttribute('min');
                var inputType = n.getAttribute('data-input');
                if (inputType === 'interval-step') n.value = 1;
                else if (inputType === 'range-to') n.value = n.getAttribute('max');
                else n.value = min;
            });
            // Uncheck all specific-value chips
            $all('[data-input="specific"] input', fs).forEach(function (c) { c.checked = false; });
        });
        // Reset to first tab
        var tabs = $all('.ceg-tab', root);
        var panels = $all('.ceg-tab-panel', root);
        tabs.forEach(function (b, i) { b.classList.toggle('is-active', i === 0); });
        panels.forEach(function (p, i) { p.classList.toggle('hidden', i !== 0); });
    }

    function computeFieldPart(root, slug) {
        var fs = root.querySelector('.ceg-fieldset[data-field="' + slug + '"]');
        if (!fs) return '*';
        var mode = fs.querySelector('input[name="mode-' + slug + '"]:checked');
        mode = mode ? mode.value : 'every';

        if (mode === 'every') return '*';
        if (mode === 'any') return '?';
        if (mode === 'interval') {
            var step = parseInt(fs.querySelector('[data-input="interval-step"]').value, 10) || 1;
            var start = parseInt(fs.querySelector('[data-input="interval-start"]').value, 10);
            if (isNaN(start)) start = 0;
            return start + '/' + step;
        }
        if (mode === 'specific') {
            var checks = $all('[data-input="specific"] input:checked', fs)
                .map(function (c) { return parseInt(c.value, 10); })
                .sort(function (a, b) { return a - b; });
            if (!checks.length) return '*';
            return checks.join(',');
        }
        if (mode === 'range') {
            var a = parseInt(fs.querySelector('[data-input="range-from"]').value, 10);
            var b = parseInt(fs.querySelector('[data-input="range-to"]').value, 10);
            if (isNaN(a) || isNaN(b)) return '*';
            if (a > b) { var t = a; a = b; b = t; }
            return a + '-' + b;
        }
        return '*';
    }

    function applyPreset(root, preset, fieldsMode) {
        // Reset all fields to "every"
        var resetSlugs = fieldsMode === 6
            ? ['s','m','h','dom','mon','dow','y']
            : ['m','h','dom','mon','dow','y'];
        resetSlugs.forEach(function (slug) {
            var fs = root.querySelector('.ceg-fieldset[data-field="' + slug + '"]');
            if (!fs) return;
            var ev = fs.querySelector('input[name="mode-' + slug + '"][value="every"]');
            if (ev) ev.checked = true;
        });
        // Helper to set a field's "specific" value
        function setSpecific(slug, vals) {
            var fs = root.querySelector('.ceg-fieldset[data-field="' + slug + '"]');
            if (!fs) return;
            var radio = fs.querySelector('input[name="mode-' + slug + '"][value="specific"]');
            if (radio) radio.checked = true;
            $all('[data-input="specific"] input', fs).forEach(function (c) {
                c.checked = vals.indexOf(parseInt(c.value, 10)) !== -1;
            });
        }
        // @hourly: 0 * * * *  (min=0)
        // @daily:  0 0 * * *
        // @weekly: 0 0 * * 0
        // @monthly:0 0 1 * *
        // @yearly: 0 0 1 1 *
        if (fieldsMode === 6) {
            setSpecific('s', [0]);
        }
        switch (preset) {
            case '@hourly':
                setSpecific('m', [0]);
                break;
            case '@daily':
                setSpecific('m', [0]); setSpecific('h', [0]);
                break;
            case '@weekly':
                setSpecific('m', [0]); setSpecific('h', [0]); setSpecific('dow', [0]);
                break;
            case '@monthly':
                setSpecific('m', [0]); setSpecific('h', [0]); setSpecific('dom', [1]);
                break;
            case '@yearly':
                setSpecific('m', [0]); setSpecific('h', [0]); setSpecific('dom', [1]); setSpecific('mon', [1]);
                break;
        }
    }

    // ---------- Parser ----------
    function setupParser(root, fieldsMode) {
        var parserPanel = root.querySelector('.ceg-parser');
        var input = $('[data-input="parser"]', parserPanel);
        var statusEl = $('[data-output="parser-status"]', parserPanel);
        var humanEl = $('[data-output="parser-human"]', parserPanel);
        var breakdownEl = $('[data-output="parser-breakdown"]', parserPanel);
        var pState = { fieldsMode: fieldsMode };

        function updatePlaceholder() {
            input.placeholder = pState.fieldsMode === 6
                ? 'e.g. 0 0 30 9 * * 1-5  (6-field with seconds)'
                : 'e.g. 30 9 * * 1-5  (5-field)';
        }

        function update() {
            var v = input.value.trim();
            if (!v) {
                statusEl.textContent = '';
                statusEl.className = 'ceg-parser-status';
                humanEl.textContent = '';
                breakdownEl.innerHTML = '';
                return;
            }
            var result = parseExpression(v, pState.fieldsMode);
            if (result.ok) {
                var detected = result.detectedFields;
                var mismatch = (detected && pState.fieldsMode && detected !== pState.fieldsMode && !result.isMacro);
                statusEl.textContent = 'Valid cron expression'
                    + (mismatch ? ' (detected ' + detected + '-field, but you selected ' + pState.fieldsMode + '-field)' : '');
                statusEl.className = 'ceg-parser-status ' + (mismatch ? 'is-warn' : 'is-ok');
                humanEl.textContent = humanize(result.normalized);
                breakdownEl.innerHTML = renderBreakdown(result);
            } else {
                statusEl.textContent = 'Invalid: ' + result.error;
                statusEl.className = 'ceg-parser-status is-err';
                humanEl.textContent = '';
                breakdownEl.innerHTML = '';
            }
        }

        input.addEventListener('input', update);

        // Format toggle in the parser panel
        $all('.ceg-fmt-radio', parserPanel).forEach(function (r) {
            r.addEventListener('change', function () {
                if (!r.checked) return;
                pState.fieldsMode = parseInt(r.value, 10) === 5 ? 5 : 6;
                // Sync all format radios (so generator panel matches)
                $all('.ceg-fmt-radio', root).forEach(function (rr) {
                    rr.checked = (parseInt(rr.value, 10) === pState.fieldsMode);
                });
                updatePlaceholder();
                update();
            });
        });

        var resetBtn = parserPanel.querySelector('[data-action="reset-parser"]');
        if (resetBtn) {
            resetBtn.addEventListener('click', function () {
                input.value = '';
                update();
                input.focus();
                resetBtn.textContent = 'Reset!';
                setTimeout(function () { resetBtn.textContent = 'Reset'; }, 1000);
            });
        }

        updatePlaceholder();
        update();
    }

    function renderBreakdown(result) {
        var rows = result.fields.map(function (f) {
            return '<tr><th>' + escapeHtml(f.label) + '</th><td><code>' + escapeHtml(f.raw) + '</code></td><td>' + escapeHtml(f.desc) + '</td></tr>';
        });
        return '<table class="ceg-breakdown-table"><tbody>' + rows.join('') + '</tbody></table>';
    }

    function escapeHtml(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    // ---------- Expression parsing / validation ----------
    // Accepts macros (@hourly, @daily, @weekly, @monthly, @yearly/@annually, @midnight, @reboot)
    // Accepts 5, 6, or 7 field expressions.
    //   5: m h dom mon dow
    //   6: s m h dom mon dow     OR     m h dom mon dow y
    //   7: s m h dom mon dow y
    function parseExpression(expr, preferredFields) {
        expr = expr.trim();
        var macroMap = {
            '@yearly':   '0 0 1 1 *',
            '@annually': '0 0 1 1 *',
            '@monthly':  '0 0 1 * *',
            '@weekly':   '0 0 * * 0',
            '@daily':    '0 0 * * *',
            '@midnight': '0 0 * * *',
            '@hourly':   '0 * * * *',
            '@reboot':   '@reboot'
        };
        if (expr.charAt(0) === '@') {
            var lower = expr.toLowerCase();
            if (lower === '@reboot') {
                return {
                    ok: true,
                    isMacro: true,
                    normalized: '@reboot',
                    fields: [{ label: 'Special', raw: '@reboot', desc: 'Run once at startup' }]
                };
            }
            if (macroMap[lower]) {
                var m = parseExpression(macroMap[lower], preferredFields);
                m.isMacro = true;
                return m;
            }
            return { ok: false, error: 'Unknown macro "' + expr + '"' };
        }

        var parts = expr.split(/\s+/);
        var slugs;
        var detected;
        if (parts.length === 5) {
            slugs = ['m', 'h', 'dom', 'mon', 'dow'];
            detected = 5;
            if (preferredFields === 6) {
                return { ok: false, error: '5-field expression provided but 6-field format is selected. Prepend a seconds value (e.g. "0 ' + expr + '") or switch to 5-field mode.' };
            }
        } else if (parts.length === 6) {
            // Heuristic: if first part looks like a seconds field and last doesn't look like a year,
            // treat as s m h dom mon dow. If last looks like a year, treat as m h dom mon dow y.
            if (looksLikeYear(parts[5]) && !looksLikeYear(parts[0])) {
                slugs = ['m', 'h', 'dom', 'mon', 'dow', 'y'];
                detected = 5; // base format is 5-field + year
            } else {
                slugs = ['s', 'm', 'h', 'dom', 'mon', 'dow'];
                detected = 6;
            }
            if (preferredFields === 5 && detected === 6) {
                return { ok: false, error: '6-field expression (with seconds) provided but 5-field format is selected. Remove the leading seconds value or switch to 6-field mode.' };
            }
        } else if (parts.length === 7) {
            slugs = ['s', 'm', 'h', 'dom', 'mon', 'dow', 'y'];
            detected = 6;
            if (preferredFields === 5) {
                return { ok: false, error: '7-field expression (with seconds + year) provided but 5-field format is selected. Switch to 6-field mode.' };
            }
        } else {
            return { ok: false, error: 'Expected 5, 6, or 7 fields, got ' + parts.length };
        }

        var fieldResults = [];
        for (var i = 0; i < parts.length; i++) {
            var slug = slugs[i];
            var res = validateField(parts[i], slug);
            if (!res.ok) {
                return { ok: false, error: FIELD_LABELS[slug] + ': ' + res.error };
            }
            fieldResults.push({
                slug: slug,
                label: capitalize(FIELD_LABELS[slug]),
                raw: parts[i],
                desc: describeField(parts[i], slug)
            });
        }
        return { ok: true, normalized: parts.join(' '), fields: fieldResults, detectedFields: detected };
    }

    function looksLikeYear(s) {
        // Year values would be 4-digit numbers or ranges/steps of 4-digit numbers.
        return /^[\d,\-\/\*]+$/.test(s) && /\b\d{4}\b/.test(s);
    }

    function validateField(raw, slug) {
        var range = FIELD_RANGES_6[slug];
        if (!range) return { ok: true };
        if (raw === '*' || raw === '?') {
            if (raw === '?' && slug !== 'dom' && slug !== 'dow') {
                return { ok: false, error: '"?" only valid for day-of-month or day-of-week' };
            }
            return { ok: true };
        }
        // Split by comma
        var segs = raw.split(',');
        for (var i = 0; i < segs.length; i++) {
            var r = validateSegment(segs[i], slug, range);
            if (!r.ok) return r;
        }
        return { ok: true };
    }

    function validateSegment(seg, slug, range) {
        // Handle step: base/step
        var stepPart = null;
        var base = seg;
        if (seg.indexOf('/') !== -1) {
            var sp = seg.split('/');
            if (sp.length !== 2) return { ok: false, error: 'Bad step syntax "' + seg + '"' };
            base = sp[0];
            stepPart = sp[1];
            if (!/^\d+$/.test(stepPart) || parseInt(stepPart, 10) < 1) {
                return { ok: false, error: 'Step must be positive integer' };
            }
        }
        // base can be: *, number, range (a-b), or name
        if (base === '*') return { ok: true };
        if (base.indexOf('-') !== -1) {
            var rp = base.split('-');
            if (rp.length !== 2) return { ok: false, error: 'Bad range "' + base + '"' };
            var a = resolveName(rp[0], slug);
            var b = resolveName(rp[1], slug);
            if (a === null || b === null) return { ok: false, error: 'Invalid value in "' + base + '"' };
            if (a < range[0] || b > range[1]) {
                return { ok: false, error: 'Value out of range ' + range[0] + '-' + range[1] };
            }
            if (a > b) return { ok: false, error: 'Range start greater than end in "' + base + '"' };
            return { ok: true };
        }
        var val = resolveName(base, slug);
        if (val === null) return { ok: false, error: 'Invalid value "' + base + '"' };
        if (val < range[0] || val > range[1]) {
            return { ok: false, error: 'Value ' + val + ' out of range ' + range[0] + '-' + range[1] };
        }
        return { ok: true };
    }

    function resolveName(tok, slug) {
        if (/^\d+$/.test(tok)) return parseInt(tok, 10);
        var up = tok.toUpperCase();
        if (slug === 'dow') {
            var idx = DOW_SHORT.indexOf(up);
            if (idx !== -1) return idx;
        }
        if (slug === 'mon') {
            var midx = MON_SHORT.indexOf(up);
            if (midx !== -1) return midx;
        }
        return null;
    }

    // ---------- Humanizer ----------
    function humanize(expr) {
        if (!expr) return '';
        if (expr === '@reboot') return 'At system startup';
        var parts = expr.split(/\s+/);
        var slugs;
        if (parts.length === 5) {
            slugs = ['m', 'h', 'dom', 'mon', 'dow'];
        } else if (parts.length === 6) {
            if (looksLikeYear(parts[5]) && !looksLikeYear(parts[0])) {
                slugs = ['m', 'h', 'dom', 'mon', 'dow', 'y'];
            } else {
                slugs = ['s', 'm', 'h', 'dom', 'mon', 'dow'];
            }
        } else if (parts.length === 7) {
            slugs = ['s', 'm', 'h', 'dom', 'mon', 'dow', 'y'];
        } else {
            return '';
        }
        var map = {};
        slugs.forEach(function (s, i) { map[s] = parts[i]; });

        var s = map.s, m = map.m, h = map.h, dom = map.dom, mon = map.mon, dow = map.dow, y = map.y;

        var timeText = '';
        var hasSeconds = typeof s !== 'undefined';

        // Frequency phrase for sub-hour
        if (hasSeconds && isEvery(s) && isEvery(m) && isEvery(h)) {
            timeText = 'Every second';
        } else if (!hasSeconds && isEvery(m) && isEvery(h)) {
            timeText = 'Every minute';
        } else if (hasSeconds && isStep(s) && isEvery(m) && isEvery(h)) {
            timeText = 'Every ' + stepValue(s) + ' seconds';
        } else if ((!hasSeconds || isSingle(s, 0)) && isStep(m) && isEvery(h)) {
            timeText = 'Every ' + stepValue(m) + ' minutes';
        } else if ((!hasSeconds || isSingle(s, 0)) && isSingle(m) && isStep(h)) {
            timeText = 'Every ' + stepValue(h) + ' hours at :' + pad(singleVal(m));
        } else if (isSingle(h) && isSingle(m) && (!hasSeconds || isSingle(s))) {
            timeText = 'At ' + pad(singleVal(h)) + ':' + pad(singleVal(m))
                + (hasSeconds && singleVal(s) !== 0 ? ':' + pad(singleVal(s)) : '');
        } else if (isSingle(h) && isSingle(m)) {
            timeText = 'At ' + pad(singleVal(h)) + ':' + pad(singleVal(m));
        } else {
            // General: describe each
            var pieces = [];
            if (hasSeconds) pieces.push(describeField(s, 's'));
            pieces.push(describeField(m, 'm'));
            pieces.push(describeField(h, 'h'));
            timeText = pieces.join(', ');
        }

        var dayText = '';
        var domEvery = isEvery(dom) || dom === '?';
        var dowEvery = isEvery(dow) || dow === '?';
        if (!domEvery && !dowEvery) {
            dayText = 'on ' + describeField(dom, 'dom') + ' and ' + describeField(dow, 'dow');
        } else if (!domEvery) {
            dayText = 'on ' + describeField(dom, 'dom');
        } else if (!dowEvery) {
            dayText = 'on ' + describeField(dow, 'dow');
        }

        var monthText = isEvery(mon) ? '' : 'in ' + describeField(mon, 'mon');
        var yearText = (typeof y === 'undefined' || isEvery(y)) ? '' : 'in year ' + describeField(y, 'y');

        return [timeText, dayText, monthText, yearText].filter(Boolean).join(' ');
    }

    function isEvery(x) { return x === '*'; }
    function isSingle(x, eq) {
        if (typeof x === 'undefined') return false;
        if (!/^\d+$/.test(x)) return false;
        if (typeof eq !== 'undefined') return parseInt(x, 10) === eq;
        return true;
    }
    function singleVal(x) { return parseInt(x, 10); }
    function isStep(x) { return typeof x === 'string' && /^(\*|\d+)\/\d+$/.test(x); }
    function stepValue(x) { return parseInt(x.split('/')[1], 10); }
    function pad(n) { return (n < 10 ? '0' : '') + n; }

    function describeField(raw, slug) {
        if (raw === '*') return 'every ' + FIELD_LABELS[slug];
        if (raw === '?') return 'any';
        // Comma-separated
        if (raw.indexOf(',') !== -1) {
            return raw.split(',').map(function (p) { return describeField(p, slug); }).join(', ');
        }
        // Step
        if (raw.indexOf('/') !== -1) {
            var sp = raw.split('/');
            var step = sp[1];
            if (sp[0] === '*') return 'every ' + step + ' ' + FIELD_LABELS[slug] + '(s)';
            if (sp[0].indexOf('-') !== -1) {
                return 'every ' + step + ' ' + FIELD_LABELS[slug] + '(s) from ' + describeField(sp[0], slug);
            }
            return 'every ' + step + ' ' + FIELD_LABELS[slug] + '(s) starting at ' + nameFor(sp[0], slug);
        }
        if (raw.indexOf('-') !== -1) {
            var rp = raw.split('-');
            return nameFor(rp[0], slug) + ' through ' + nameFor(rp[1], slug);
        }
        return nameFor(raw, slug);
    }

    function nameFor(val, slug) {
        var num = resolveName(val, slug);
        if (num === null) return val;
        if (slug === 'dow') return DOW_NAMES[num % 7];
        if (slug === 'mon') return MON_NAMES[num];
        if (slug === 'h') return pad(num) + ':00';
        if (slug === 'm' || slug === 's') return String(num);
        if (slug === 'dom') return 'day ' + num;
        if (slug === 'y') return String(num);
        return String(num);
    }

    function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

    // ---------- Bootstrap ----------
    function boot() {
        $all('.ceg-wrap').forEach(init);
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
