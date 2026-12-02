/* ════════════════════════════════════════════════════
   PULSE — Dashboard sections

   The dashboard's job is to answer "what needs me today", so every
   section here is something a PM acts on: who is away and when, which
   person is carrying which work, what changed since yesterday, and
   whether the reports that were promised actually went out.

   One module so the four sections share a clock, a people list and a
   formatting vocabulary instead of each inventing their own.
   ════════════════════════════════════════════════════ */
var PulseDash = (function () {
  'use strict';

  /* The seeded dataset lives in April 2026, so "today", "this week" and
     "the last 24 hours" are measured against the data's own clock. */
  var TODAY = new Date(2026, 3, 9);          /* Thu 9 Apr 2026 */

  var PEOPLE = [
    { id: 'sk', name: 'Sarah Kim',    ini: 'SK', role: 'PM',     bg: 'var(--avatar-blue-bg)',   fg: 'var(--avatar-blue-ink)'   },
    { id: 'lm', name: 'Lucas Mora',   ini: 'LM', role: 'DEV',    bg: 'var(--avatar-amber-bg)',  fg: 'var(--avatar-amber-ink)'  },
    { id: 'tr', name: 'Tom Reeves',   ini: 'TR', role: 'QA',     bg: 'var(--success-light)',    fg: '#065f46'                  },
    { id: 'ak', name: 'Anna Koch',    ini: 'AK', role: 'PM',     bg: 'var(--avatar-violet-bg)', fg: 'var(--avatar-violet-ink)' },
    { id: 'mv', name: 'Marta Vidal',  ini: 'MV', role: 'DEV',    bg: '#fff7ed',                 fg: 'var(--warning-ink)'       },
    { id: 'ch', name: 'Clara Haddad', ini: 'CH', role: 'DESIGN', bg: 'var(--avatar-pink-bg)',   fg: 'var(--avatar-pink-ink)'   },
    { id: 'jr', name: 'Jake Rivera',  ini: 'JR', role: 'DEV',    bg: 'var(--avatar-blue-bg)',   fg: 'var(--avatar-blue-ink)'   }
  ];

  /* Time off, as whole days. A Gantt row is drawn from these. */
  var DAYS_OFF = [
    { who: 'sk', from: '2026-04-13', to: '2026-04-16', kind: 'Holiday',  project: 'EventSquid'  },
    { who: 'lm', from: '2026-04-09', to: '2026-04-10', kind: 'Holiday',  project: 'Chantmasters' },
    { who: 'tr', from: '2026-04-15', to: '2026-04-15', kind: 'Personal', project: 'Carmnet'      },
    { who: 'ak', from: '2026-04-20', to: '2026-04-21', kind: 'Holiday',  project: 'TAPP'         },
    { who: 'mv', from: '2026-04-22', to: '2026-04-28', kind: 'Holiday',  project: 'TAPP'         },
    { who: 'ch', from: '2026-04-10', to: '2026-04-10', kind: 'Sick',     project: 'DesignOps'    }
  ];

  /* The six states Pulse stores, in board order. Working first in the
     matrix below, because that is the column a PM reads first. */
  var STATES = [
    { id: 'working',   name: 'Working',   color: 'var(--board-working)'   },
    { id: 'blocked',   name: 'Blocked',   color: 'var(--board-blocked)'   },
    { id: 'review',    name: 'In Review', color: 'var(--board-review)'    },
    { id: 'unstarted', name: 'Unstarted', color: 'var(--board-unstarted)' },
    { id: 'icebox',    name: 'Icebox',    color: 'var(--board-icebox)'    },
    { id: 'done',      name: 'Done',      color: 'var(--board-done)'      }
  ];

  /* Open efforts by person and state, across the projects this PM runs. */
  var LOAD = {
    sk: { working: 2, blocked: 0, review: 1, unstarted: 3, icebox: 1, done: 4 },
    lm: { working: 5, blocked: 1, review: 2, unstarted: 4, icebox: 0, done: 6 },
    tr: { working: 1, blocked: 0, review: 4, unstarted: 2, icebox: 2, done: 3 },
    ak: { working: 2, blocked: 1, review: 0, unstarted: 1, icebox: 0, done: 2 },
    mv: { working: 4, blocked: 2, review: 1, unstarted: 2, icebox: 1, done: 5 },
    ch: { working: 3, blocked: 0, review: 2, unstarted: 5, icebox: 3, done: 7 },
    jr: { working: 6, blocked: 1, review: 1, unstarted: 2, icebox: 0, done: 4 }
  };

  /* Movements in the last 24 hours. Several of these are the same person
     doing the same thing to several efforts, which is why the renderer
     groups them rather than printing one line each. */
  var MOVES = [
    { who: 'sk', at: '2026-04-09 08:52', verb: 'moved', to: 'In Review', effort: 'Onboarding stepper',       project: 'EventSquid' },
    { who: 'sk', at: '2026-04-09 08:54', verb: 'moved', to: 'In Review', effort: 'Password reset flow',      project: 'EventSquid' },
    { who: 'sk', at: '2026-04-09 08:55', verb: 'moved', to: 'In Review', effort: 'Email templates',          project: 'EventSquid' },
    { who: 'tr', at: '2026-04-09 08:20', verb: 'moved', to: 'Blocked',   effort: 'Websocket sync',           project: 'EventSquid' },
    { who: 'lm', at: '2026-04-09 07:40', verb: 'moved', to: 'Done',      effort: 'User profile page v2',     project: 'TAPP'       },
    { who: 'lm', at: '2026-04-09 07:41', verb: 'moved', to: 'Done',      effort: 'Avatar upload',            project: 'TAPP'       },
    { who: 'ak', at: '2026-04-08 17:10', verb: 'commented on',           effort: 'Permissions matrix UI',    project: 'TAPP'       },
    { who: 'ch', at: '2026-04-08 16:05', verb: 'moved', to: 'Working',   effort: 'Mobile responsive audit',  project: 'TAPP'       },
    { who: 'ch', at: '2026-04-08 16:06', verb: 'moved', to: 'Working',   effort: 'Nav components',           project: 'TAPP'       },
    { who: 'ch', at: '2026-04-08 16:08', verb: 'moved', to: 'Working',   effort: 'Token migration',          project: 'DesignOps'  },
    { who: 'mv', at: '2026-04-08 15:30', verb: 'flagged',                effort: 'Vendor SSO sandbox',       project: 'Carmnet'    },
    { who: 'jr', at: '2026-04-08 14:02', verb: 'moved', to: 'Working',   effort: 'Billing portal webhook',   project: 'Chantmasters' }
  ];

  /* Temperature reviews run Tuesday and Friday. A review is "sent" when
     the client got it; "scheduled" means it is due and has not gone. */
  var REVIEW_DAYS = [2, 5];                  /* Tue, Fri */

  var REPORTS = [
    { project: 'EventSquid',   kind: 'Temperature review', due: '2026-04-07', sent: '2026-04-07 16:40' },
    { project: 'Chantmasters', kind: 'Temperature review', due: '2026-04-07', sent: '2026-04-07 17:12' },
    { project: 'Carmnet',      kind: 'Temperature review', due: '2026-04-07', sent: null },
    { project: 'TAPP',         kind: 'Temperature review', due: '2026-04-07', sent: '2026-04-08 09:05' },
    { project: 'DesignOps',    kind: 'Temperature review', due: '2026-04-07', sent: null },
    { project: 'EventSquid',   kind: 'Weekly hours',       due: '2026-04-06', sent: '2026-04-06 18:00' },
    { project: 'TAPP',         kind: 'Weekly hours',       due: '2026-04-06', sent: '2026-04-06 18:02' },
    { project: 'Carmnet',      kind: 'Weekly hours',       due: '2026-04-06', sent: null }
  ];

  /* ── helpers ──────────────────────────────────────── */
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function person(id) {
    for (var i = 0; i < PEOPLE.length; i++) if (PEOPLE[i].id === id) return PEOPLE[i];
    return null;
  }
  function parse(iso) {
    var p = String(iso).slice(0, 10).split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function parseAt(s) {
    var d = parse(s), t = String(s).slice(11);
    if (t) d.setHours(+t.slice(0, 2), +t.slice(3, 5));
    return d;
  }
  function dayDiff(a, b) { return Math.round((b - a) / 86400000); }
  function fmtDay(d) {
    return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()] + ' ' + d.getDate();
  }
  function avatar(p, cls) {
    return '<span class="av ' + (cls || 'av-sm') + '" style="background:' + p.bg + ';color:' + p.fg + '">' + p.ini + '</span>';
  }

  return {
    TODAY: TODAY, PEOPLE: PEOPLE, DAYS_OFF: DAYS_OFF, STATES: STATES, LOAD: LOAD,
    MOVES: MOVES, REVIEW_DAYS: REVIEW_DAYS, REPORTS: REPORTS,
    esc: esc, person: person, parse: parse, parseAt: parseAt,
    dayDiff: dayDiff, fmtDay: fmtDay, avatar: avatar
  };
})();


/* ════════════════════════════════════════════════════
   PULSE — Dashboard section renderers
   ════════════════════════════════════════════════════ */
(function (PD) {
  'use strict';

  var esc = PD.esc, person = PD.person, avatar = PD.avatar;

  /* ── Days off, as a Gantt ────────────────────────────
     A list of dates cannot answer "is anyone away while this ships"; a bar
     against a calendar can. Four weeks from the start of this week, with
     weekends shaded so a Friday-to-Monday gap reads as one absence. */
  PD.renderDaysOff = function (hostId, weeks) {
    var host = document.getElementById(hostId); if (!host) return;
    weeks = weeks || 4;

    var start = new Date(PD.TODAY);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));   /* Monday */
    var span = weeks * 7;

    /* Month and day scale */
    var head = '<div class="dg-scale">';
    for (var i = 0; i < span; i++) {
      var d = new Date(start); d.setDate(d.getDate() + i);
      var weekend = d.getDay() === 0 || d.getDay() === 6;
      var today = PD.dayDiff(d, PD.TODAY) === 0;
      head += '<span class="dg-tick' + (weekend ? ' weekend' : '') + (today ? ' today' : '') + '"' +
              ' title="' + PD.fmtDay(d) + '">' +
              (d.getDate() === 1 || i === 0 ? '<b>' + PD.fmtDay(d) + '</b>' : (d.getDay() === 1 ? d.getDate() : '')) +
              '</span>';
    }
    head += '</div>';

    /* One row per person who is away in the window; nobody away, no row. */
    var rows = '';
    PD.PEOPLE.forEach(function (p) {
      var mine = PD.DAYS_OFF.filter(function (o) {
        var from = PD.parse(o.from), to = PD.parse(o.to);
        return PD.dayDiff(start, to) >= 0 && PD.dayDiff(start, from) < span;
      }).filter(function (o) { return o.who === p.id; });
      if (!mine.length) return;

      var bars = '';
      mine.forEach(function (o) {
        var from = PD.parse(o.from), to = PD.parse(o.to);
        var off = Math.max(0, PD.dayDiff(start, from));
        var end = Math.min(span - 1, PD.dayDiff(start, to));
        var len = end - off + 1;
        var days = PD.dayDiff(from, to) + 1;
        bars += '<span class="dg-bar k-' + o.kind.toLowerCase() + '"' +
                ' style="left:' + (off / span * 100) + '%;width:' + (len / span * 100) + '%"' +
                ' title="' + esc(p.name) + ' · ' + esc(o.kind) + ' · ' + PD.fmtDay(from) +
                (days > 1 ? '–' + PD.fmtDay(to) : '') + ' · ' + days + ' day' + (days === 1 ? '' : 's') + '">' +
                (len > 2 ? esc(o.kind) : '') + '</span>';
      });

      rows += '<div class="dg-row">' +
                '<span class="dg-who">' + avatar(p) + '<span class="dg-who-name">' + esc(p.name.split(' ')[0]) + '</span></span>' +
                '<span class="dg-lane">' + laneBg(start, span) + bars + '</span>' +
              '</div>';
    });

    host.innerHTML = rows
      ? '<div class="dg-head"><span class="dg-who"></span>' + head + '</div>' + rows
      : '<div class="dash-empty">Nobody is booked off in the next ' + weeks + ' weeks.</div>';
  };

  /* Weekend shading and the today line, drawn once per lane */
  function laneBg(start, span) {
    var h = '';
    for (var i = 0; i < span; i++) {
      var d = new Date(start); d.setDate(d.getDate() + i);
      var weekend = d.getDay() === 0 || d.getDay() === 6;
      var today = PD.dayDiff(d, PD.TODAY) === 0;
      if (weekend) h += '<span class="dg-cell weekend" style="left:' + (i / span * 100) + '%;width:' + (100 / span) + '%"></span>';
      if (today)   h += '<span class="dg-today" style="left:' + ((i + 0.5) / span * 100) + '%"></span>';
    }
    return h;
  }

  /* ── Efforts × person × status ───────────────────────
     Working comes first and is the only column that carries weight, because
     "who is actually on something right now" is the question this answers.
     Done is left out: it is not load. */
  PD.renderMatrix = function (hostId) {
    var host = document.getElementById(hostId); if (!host) return;
    var states = PD.STATES.filter(function (s) { return s.id !== 'done'; });

    var peak = 0;
    PD.PEOPLE.forEach(function (p) {
      states.forEach(function (s) { peak = Math.max(peak, (PD.LOAD[p.id] || {})[s.id] || 0); });
    });

    var h = '<table class="mx"><thead><tr><th class="mx-who">Person</th>';
    states.forEach(function (s) {
      h += '<th class="mx-st' + (s.id === 'working' ? ' lead' : '') + '">' +
             '<span class="mx-dot" style="background:' + s.color + '"></span>' + esc(s.name) + '</th>';
    });
    h += '<th class="mx-total">Open</th></tr></thead><tbody>';

    /* Heaviest Working load first — the row a PM wants at the top. */
    PD.PEOPLE.slice().sort(function (a, b) {
      return ((PD.LOAD[b.id] || {}).working || 0) - ((PD.LOAD[a.id] || {}).working || 0);
    }).forEach(function (p) {
      var load = PD.LOAD[p.id] || {}, open = 0;
      h += '<tr onclick="location.href=\'project-detail.html\'" title="Open ' + esc(p.name) + '\u2019s efforts">' +
             '<td class="mx-who">' + avatar(p) +
             '<span class="mx-who-name">' + esc(p.name) + '</span>' +
             '<span class="mx-who-role">' + esc(p.role) + '</span></td>';
      states.forEach(function (s) {
        var n = load[s.id] || 0;
        open += n;
        var weight = peak ? n / peak : 0;
        h += '<td class="mx-cell' + (s.id === 'working' ? ' lead' : '') + (n ? '' : ' zero') + '">' +
               (n ? '<span class="mx-pip" style="background:' + s.color + ';opacity:' + (0.5 + weight * 0.5).toFixed(2) + '">' + n + '</span>'
                  : '<span class="mx-none">·</span>') +
             '</td>';
      });
      h += '<td class="mx-total">' + open + '</td></tr>';
    });
    h += '</tbody></table>';
    host.innerHTML = h;
  };

  /* ── What moved in the last 24 hours ─────────────────
     Twelve lines of "X moved Y" is noise when nine of them are the same
     person clearing the same column. Same person + same verb + same
     destination collapses into one line that names the efforts. */
  PD.renderMoves = function (hostId) {
    var host = document.getElementById(hostId); if (!host) return;
    var cutoff = new Date(PD.TODAY); cutoff.setDate(cutoff.getDate() - 1);

    var recent = PD.MOVES.filter(function (m) { return PD.parseAt(m.at) >= cutoff; })
                         .sort(function (a, b) { return PD.parseAt(b.at) - PD.parseAt(a.at); });

    var groups = [], index = {};
    recent.forEach(function (m) {
      var key = m.who + '|' + m.verb + '|' + (m.to || '');
      if (index[key] === undefined) {
        index[key] = groups.length;
        groups.push({ who: m.who, verb: m.verb, to: m.to, at: m.at, items: [] });
      }
      groups[index[key]].items.push(m);
    });

    if (!groups.length) { host.innerHTML = '<div class="dash-empty">Nothing moved in the last 24 hours.</div>'; return; }

    host.innerHTML = groups.map(function (g) {
      var p = person(g.who) || { name: g.who, ini: '??', bg: 'var(--slate-100)', fg: 'var(--text-secondary)' };
      var n = g.items.length;
      var names = g.items.map(function (m) { return m.effort; });
      var what = n === 1
        ? '<span class="mv-eff">' + esc(names[0]) + '</span>'
        : '<span class="mv-eff">' + esc(names[0]) + '</span> and <b>' + (n - 1) + ' more</b>';
      var dest = g.to ? ' to <span class="mv-to">' + esc(g.to) + '</span>' : '';
      var projects = names.length ? g.items.map(function (m) { return m.project; }) : [];
      var uniq = projects.filter(function (v, i) { return projects.indexOf(v) === i; });
      return '<a class="mv-item" href="project-detail.html"' + (n > 1 ? ' title="' + esc(names.join(', ')) + '"' : '') + '>' +
               avatar(p) +
               '<span class="mv-body">' +
                 '<span class="mv-line"><b>' + esc(p.name) + '</b> ' + esc(g.verb) +
                   (n > 1 ? ' <b>' + n + '</b> efforts' : '') + ' ' + what + dest + '</span>' +
                 '<span class="mv-meta">' + since(g.at) + ' · ' + esc(uniq.join(', ')) + '</span>' +
               '</span>' +
             '</a>';
    }).join('');
  };

  function since(at) {
    var mins = Math.round((PD.TODAY.getTime() + 9 * 3600000 - PD.parseAt(at).getTime()) / 60000);
    if (mins < 60) return Math.max(1, mins) + 'm ago';
    var hrs = Math.round(mins / 60);
    return hrs + 'h ago';
  }

  /* ── Reports: promised against sent ──────────────────
     A report that was scheduled and never went out is invisible until a
     client asks for it, so the gap is what this section leads with. */
  PD.renderReports = function (hostId, summaryId) {
    var host = document.getElementById(hostId); if (!host) return;

    var sent = PD.REPORTS.filter(function (r) { return r.sent; });
    var missing = PD.REPORTS.filter(function (r) { return !r.sent; });
    var late = sent.filter(function (r) { return PD.parse(r.sent) > PD.parse(r.due); });

    var sum = document.getElementById(summaryId);
    if (sum) {
      sum.innerHTML = '<b>' + sent.length + '</b> of ' + PD.REPORTS.length + ' sent' +
        (missing.length ? ' · <span class="rp-bad">' + missing.length + ' outstanding</span>' : '') +
        (late.length ? ' · <span class="rp-warn">' + late.length + ' late</span>' : '');
    }

    host.innerHTML = PD.REPORTS.slice().sort(function (a, b) {
      return (a.sent ? 1 : 0) - (b.sent ? 1 : 0);
    }).map(function (r) {
      var state = !r.sent ? 'missing' : (PD.parse(r.sent) > PD.parse(r.due) ? 'late' : 'sent');
      var label = state === 'missing' ? 'Not sent' : (state === 'late' ? 'Sent late' : 'Sent');
      return '<a class="rp-row is-' + state + '" href="project-detail.html">' +
               '<span class="rp-proj">' + esc(r.project) + '</span>' +
               '<span class="rp-kind">' + esc(r.kind) + '</span>' +
               '<span class="rp-due">due ' + PD.fmtDay(PD.parse(r.due)) + '</span>' +
               '<span class="rp-state">' + label + '</span>' +
             '</a>';
    }).join('');
  };

  /* ── Review cadence ──────────────────────────────────
     Temperature reviews run Tuesday and Friday; the card says which one is
     next and how many are still open against the last one. */
  PD.renderReviewCadence = function (hostId) {
    var host = document.getElementById(hostId); if (!host) return;

    function nextOn(from) {
      var d = new Date(from);
      for (var i = 1; i <= 7; i++) {
        d.setDate(d.getDate() + 1);
        if (PD.REVIEW_DAYS.indexOf(d.getDay()) !== -1) return new Date(d);
      }
      return null;
    }
    var next = nextOn(PD.TODAY);
    var pending = PD.REPORTS.filter(function (r) { return r.kind === 'Temperature review' && !r.sent; });

    host.innerHTML =
      '<div class="rv-cad">' +
        '<div class="rv-cad-days">' +
          ['Mon','Tue','Wed','Thu','Fri'].map(function (d, i) {
            var on = PD.REVIEW_DAYS.indexOf(i + 1) !== -1;
            var isNext = next && next.getDay() === i + 1;
            return '<span class="rv-day' + (on ? ' on' : '') + (isNext ? ' next' : '') + '">' + d + '</span>';
          }).join('') +
        '</div>' +
        '<div class="rv-cad-txt">Temperature reviews run <b>Tuesday</b> and <b>Friday</b>. ' +
          'Next: <b>' + (next ? PD.fmtDay(next) : '—') + '</b>.</div>' +
      '</div>' +
      (pending.length
        ? '<div class="rv-pending">' + pending.map(function (r) {
            return '<a class="rv-pending-row" href="project-detail.html">' +
                     '<span class="rv-pending-proj">' + esc(r.project) + '</span>' +
                     '<span class="rv-pending-note">not sent · due ' + PD.fmtDay(PD.parse(r.due)) + '</span>' +
                     '<span class="rv-pending-go">Review</span>' +
                   '</a>';
          }).join('') + '</div>'
        : '<div class="dash-empty">Every temperature review is sent.</div>');
  };

  /* ── Pending-review notifications ────────────────────
     A toggle that is only honest if it survives a reload, so it is stored
     the same way section visibility is. */
  var NOTIFY_KEY = 'pulse.reviewNotify.v1';
  PD.reviewNotify = function () {
    try { return localStorage.getItem(NOTIFY_KEY) !== 'off'; } catch (e) { return true; }
  };
  PD.setReviewNotify = function (on) {
    try { localStorage.setItem(NOTIFY_KEY, on ? 'on' : 'off'); } catch (e) { /* private window */ }
  };
})(PulseDash);
