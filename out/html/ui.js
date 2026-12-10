// Interface layer for Red October: Fall of Empire.
// Loaded after game.js: replaces the sidebar with bar charts, shows what each choice changed,
// and decorates the party-select screen. Everything is read from dendryUI.dendryEngine.state.qualities.
(function() {
  'use strict';

  function engine() { return window.dendryUI && window.dendryUI.dendryEngine; }
  function qualities() { var e = engine(); return e && e.state ? e.state.qualities : null; }
  // What the panels show: a copy of the qualities with the derived numbers (factions as shares, dissent, polls, the
  // rounded d_* values) brought up to date. The live qualities are not touched, so the game in the browser runs exactly
  // as the headless tests run it, where these are recomputed only at the turn (post_event.scene.dry).
  function shown() {
    var Q = qualities();
    if (!Q || Q.started !== 1 || !window.RO) { return Q; }
    var V = Object.assign({}, Q);
    try { window.RO.updateFactions(V); window.RO.updatePolls(V); window.RO.display(V); } catch (e) { return Q; }
    return V;
  }
  function sceneId() { var e = engine(); return e && e.state ? (e.state.sceneId || '') : ''; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function num(x) { return typeof x === 'number' && isFinite(x) ? x : 0; }
  // members are counted in thousands: 1158 -> "1,158,000"
  function members(k) { return (Math.round(k) * 1000).toLocaleString('en-GB'); }
  function clamp(x, lo, hi) { return x < lo ? lo : (x > hi ? hi : x); }

  // ---------- words (the same thresholds as the qdisplay files) ----------
  function pick(v, steps) {
    for (var i = 0; i < steps.length - 1; i++) { if (v < steps[i][0]) { return steps[i][1]; } }
    return steps[steps.length - 1][1];
  }
  var WORDS = {
    level: [[15, 'very low'], [35, 'low'], [60, 'middling'], [80, 'high'], [1e9, 'very high']],
    bread: [[15, 'famine'], [30, 'severe shortages'], [50, 'shortages'], [70, 'tight'], [1e9, 'adequate']],
    ruble: [[15, 'worthless'], [30, 'collapsing'], [50, 'weak'], [70, 'strained'], [1e9, 'stable']],
    rel: [[20, 'hostile'], [40, 'cold'], [60, 'cooperative'], [75, 'friendly'], [1e9, 'close']],
    dissent: [[5, 'very low'], [15, 'low'], [31, 'medium'], [50, 'high'], [1e9, 'very high']],
    // the game is lost when the front reaches 72 (post_event.scene.dry): the bar has a tick there
    front: [[15, 'Whites contained'], [35, 'Whites on the offensive'], [55, 'front wavering'], [65, 'Whites advancing'], [72, 'Whites near Moscow'], [1e9, 'Moscow lost']]
  };
  var ALLIANCE = ['no alliance', 'cooperation', 'bloc', 'coalition'];
  var LEGALITY = ['banned', 'expelled', 'tolerated', 'legal'];
  var PHASE = ['', 'Dual power', 'Assembly crisis', 'Soviet opposition', 'Civil War', 'Kronstadt and NEP'];
  var MONTHS = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function dateText(Q) {
    var half = (Q.turn_length < 1) ? (Q.half_month ? 'Late ' : 'Early ') : '';
    return half + MONTHS[Q.month] + ' ' + Q.year;
  }

  // ---------- bars ----------
  function scoreColor(v, goodHigh) {
    var t = clamp(goodHigh ? v : 100 - v, 0, 100);
    return 'hsl(' + Math.round(t * 1.15) + ', 52%, 44%)';
  }
  var turnSnap = null, prevTurnSnap = null;

  function arrow(key, goodHigh, Q) {
    if (!prevTurnSnap || prevTurnSnap[key] === undefined) { return ''; }
    var d = Math.round(num(Q[key])) - Math.round(prevTurnSnap[key]);
    if (Math.abs(d) < 2) { return ''; }
    var good = (d > 0) === goodHigh;
    return ' <span class="sb-arrow ' + (good ? 'good' : 'bad') + '" title="since last turn">' + (d > 0 ? '▲' : '▼') + '</span>';
  }
  function barRow(label, value, word, color, extra, ticks, gates) {
    var w = clamp(value, 0, 100);
    var t = '';
    if (ticks) { for (var i = 0; i < ticks.length; i++) { t += '<span class="sb-tick" style="left:' + ticks[i] + '%"></span>'; } }
    if (gates) { for (var j = 0; j < gates.length; j++) { t += '<span class="sb-tick sb-gate" style="left:' + gates[j] + '%"></span>'; } }
    return '<div class="sb-row"><div class="sb-label"><span>' + label + '</span><span class="sb-word">' + esc(word) + (extra || '') + '</span></div>' +
      '<div class="sb-bar"><div class="sb-fill" style="width:' + w + '%;background:' + color + '"></div>' + t + '</div></div>';
  }
  function statRow(Q, key, label, words, goodHigh, ticks) {
    var v = num(Q[key]);
    return barRow(label, v, pick(v, WORDS[words]), scoreColor(v, goodHigh), arrow(key, goodHigh, Q), ticks);
  }

  // ---------- the tabs ----------
  function renderMain(Q) {
    var h = '<div class="sb-date">' + esc(dateText(Q)) + '</div><div class="sb-phase">' + esc(PHASE[clamp(Q.phase || 1, 1, 5)]) + '</div>';
    h += '<table class="sb-kv"><tr><td>Resources</td><td>' + Math.round(num(Q.resources)) + '</td></tr>' +
         '<tr><td>Members</td><td>' + members(num(Q.members)) + (num(Q.members) >= num(Q.mem_cap) - 0.5 && num(Q.mem_cap) > 0 ? ' <small title="The most members the party can hold">(at its limit)</small>' : '') + '</td></tr>' +
         '<tr><td>Legal status</td><td>' + LEGALITY[clamp(Math.round(num(Q.legality)), 0, 3)] + '</td></tr></table>';
    // the Menshevik exile ending is decided by the party's state at the end: warn while it is in danger (RO.exileRisk)
    var risk = window.RO && window.RO.exileRisk ? window.RO.exileRisk(Q) : null;
    if (risk) {
      h += '<div class="sb-warn" title="Standing with the Red Army against the Whites, readmission to the soviets and keeping repression down win back the party\'s standing.">⚠ ' +
        (risk.level === 2 ? 'As things stand, the party will be driven abroad when the game ends in December 1921: ' : 'The party is close to exile: ') + esc(risk.reasons.join('; ')) + '.</div>';
    }
    var d = num(Q.dissent) * 100;
    h += barRow('Party dissent', d, pick(d, WORDS.dissent), scoreColor(d * 1.6, false), '');
    h += '<div class="sb-section">The country</div>';
    h += statRow(Q, 'bread', 'Bread supply', 'bread', true);
    h += statRow(Q, 'ruble', 'The ruble', 'ruble', true);
    h += statRow(Q, 'war_weariness', Q.at_war ? 'War weariness' : 'Civil War weariness', 'level', false);
    if (!Q.bol_regime && Q.at_war) { h += statRow(Q, 'army_discipline', 'Army discipline', 'level', true); }
    h += statRow(Q, 'land_pressure', 'Land pressure', 'level', false);
    if (!Q.bol_regime) {
      h += statRow(Q, 'bolshevik', 'Bolshevik strength', 'level', false);
      h += statRow(Q, 'right_threat', 'Threat from the Right', 'level', false);
    }
    h += statRow(Q, 'soviet_democracy', 'Soviet democracy', 'level', true);
    if (num(Q.repression) > 4) { h += statRow(Q, 'repression', 'Repression', 'level', false); }
    if (Q.bol_regime && num(Q.dix) >= 34) {
      h += statRow(Q, 'white_front', 'The front', 'front', false, [72]);
      if (num(Q.white_front) >= 60) {
        h += '<div class="sb-warn" title="Joining Komuch, the Directory or the Admiral, and the other options marked (raises the White front), push it up; the Red Army holds it back.">⚠ The Whites are close. If the front reaches the tick, they take Moscow and the game is lost.</div>';
      }
    }
    if (DEBUG) { h += renderDebug(Q); }
    return h;
  }

  // ---------- hidden numbers, for balance testing: open the game with ?debug in the address ----------
  var DEBUG = /[?&]debug\b/.test(window.location.search);
  function renderDebug(Q) {
    var RO = window.RO, rows = [], r1 = function(x) { return Math.round(num(x) * 10) / 10; };
    var add = function(k, v) { rows.push('<tr><td>' + esc(k) + '</td><td>' + esc(String(v)) + '</td></tr>'); };
    try {
      add('turn / dix / phase', num(Q.turn) + ' / ' + num(Q.dix) + ' / ' + num(Q.phase));
      add('difficulty', num(Q.difficulty));
      add('grievance', r1(RO.grievance(Q)));
      add('Bolshevik power (insurrection)', r1(RO.bolPower(Q)));
      add('Kornilov force / resistance', r1(RO.kornilovForce(Q)) + ' / ' + r1(RO.kornilovResistance(Q, 0)));
      add('strength (break threshold ' + RO.STRIKE_AT + ')', r1(RO.strength(Q)));
      var off = RO.offence(Q);
      RO.CAMPS.forEach(function(k) {
        add('hostility ' + k + ' (now / target / months)', r1(Q['ant_' + k]) + ' / ' + r1(RO.campTarget(Q, k, off)) + ' / ' + r1(Q['opp_' + k + '_age']));
        add('strength ' + k, Math.round(RO.campPower(Q, k)) + ' (acts from ' + RO.ACT_FROM + ', arms from ' + RO.ARMS_AT + ')');
        add('odds ' + k + ' / timer / pending', Math.round(100 * RO.squashOdds(Q, k)) + '% / ' + r1(Q['opp_' + k + '_timer']) + ' / ' + num(Q['opp_' + k + '_ev']));
      });
      add('relations ally / third / bol / kad', [Q.rel_ally, Q.rel_lsr, Q.rel_bol, Q.rel_kad].map(r1).join(' / '));
      add('alliances ally / third / bol', [Q.ally_lvl, Q.ally_lsr, Q.ally_bol].map(num).join(' / '));
      add('dissent', r1(num(Q.dissent) * 100) + '%');
      add('white front / red army', r1(Q.white_front) + ' / ' + r1(Q.red_army));
      add('legality / members', num(Q.legality) + ' / ' + Math.round(num(Q.members)));
      add('Vikzhel score', r1(Q.vik_score));
    } catch (e) { add('error', e.message); }
    return '<div class="sb-section">Hidden numbers</div><table class="sb-kv sb-debug">' + rows.join('') + '</table>';
  }

  function thirdLabel(Q) {
    if (Q.player_party === 'lsr') { return 'Mensheviks'; }
    if (Q.player_party === 'sr' && !Q.lsr_split) { return 'Left SR faction'; }
    return 'Left SRs';
  }
  function relRow(Q, key, label, lvlKey, gates) {
    var v = num(Q[key]);
    var lvl = lvlKey ? num(Q[lvlKey]) : 0;
    var badge = lvlKey ? ' <span class="sb-badge lvl' + lvl + '">' + ALLIANCE[clamp(lvl, 0, 3)] + '</span>' : '';
    return barRow(label, v, pick(v, WORDS.rel), '#7a5a2b', badge + arrow(key, true, Q), [40, 60, 75], gates);
  }
  // under the Bolsheviks, the relations each party's way to a win needs (the rules are in the events named)
  var BOL_GATES = {
    menshevik: [[43], 'Red tick: 43, what the economic programme of summer 1919 and the demand for free soviets at the Eighth Congress (December 1920) need. Goodwill fades by itself, so keep it above the line.'],
    sr: [[33, 35], 'Red ticks: 33, what the peasant programme of summer 1919 needs, and 35, the demand for free soviets in December 1920. Goodwill fades by itself.'],
    lsr: [[38], 'Red tick: 38, what the peasant bargain of 1921 needs. Goodwill fades by itself.']
  };
  function renderParties(Q) {
    var h = '<div class="sb-section">Relations and alliances</div>';
    h += relRow(Q, 'rel_ally', esc(Q.partner_name), 'ally_lvl');
    h += relRow(Q, 'rel_lsr', esc(thirdLabel(Q)), 'ally_lsr');
    var gate = num(Q.bol_regime) === 1 ? BOL_GATES[Q.player_party] : null;
    h += relRow(Q, 'rel_bol', 'Bolsheviks', 'ally_bol', gate ? gate[0] : null);
    h += relRow(Q, 'rel_kad', 'Kadets', null);
    h += '<div class="sb-note">Ticks mark the levels: cooperation 40, bloc 60, coalition 75.' + (gate ? ' ' + gate[1] : '') + '</div>';
    return h;
  }

  function renderCurrents(Q) {
    var h = '<div class="sb-section">Party currents</div>';
    var fs = Q.factions || [];
    for (var i = 0; i < fs.length; i++) {
      var f = fs[i], s = num(Q[f + '_strength']), d = num(Q[f + '_dissent']);
      if (s < 0.5 && f !== 'defencist' && f !== 'intl') { continue; }
      var dw = pick(d, WORDS.dissent);
      h += barRow(esc(Q['flabel_' + f] || f), clamp(s * 1.6, 0, 100), Math.round(s) + '%', '#4d6a8a',
                  ' <span class="sb-diss ' + (d >= 31 ? 'bad' : (d >= 15 ? 'mid' : 'good')) + '">dissent: ' + esc(dw) + '</span>');
    }
    return h;
  }

  var PARTY_COLORS = {bol: '#b3261e', lsr: '#d9822b', sr: '#4a7c3a', men: '#2f5d9b', kad: '#8a6d3b', pop: '#8e6fa8', nat: '#3e9a9a', oth: '#999999'};
  function renderSupport(Q) {
    var arena = Q.phase <= 1 ? 'Congress of Soviets, projected' : (Q.phase === 2 ? 'Constituent Assembly, projected' : 'City soviets, projected');
    var h = '<div class="sb-section">Support</div><div class="sb-note">' + arena + '</div>';
    var rows = [
      ['bol', 'Bolsheviks', num(Q.poll_bol)], ['sr', 'SRs', num(Q.poll_sr)], ['men', 'Mensheviks', num(Q.poll_men)],
      ['kad', 'Kadets', num(Q.poll_kad)], ['pop', 'Popular Socialists, Trudoviks', num(Q.poll_pop)],
      ['nat', 'National parties', num(Q.poll_nat)], ['oth', 'Anarchists and others', num(Q.poll_oth)]
    ];
    if (Q.lsr_split) { rows.push(['lsr', 'Left SRs', num(Q.poll_lsr)]); }
    else if (Q.player_party === 'lsr') { rows.push(['lsr', 'Left SRs (on SR lists)', num(Q.poll_lsr_in)]); }
    rows.sort(function(a, b) { return b[2] - a[2]; });
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var mine = (r[0] === Q.player_slot);
      h += '<div class="sb-row' + (mine ? ' mine' : '') + '"><div class="sb-label"><span>' + esc(r[1]) + (mine ? ' ◄' : '') + '</span><span class="sb-word">' + Math.round(r[2]) + '%</span></div>' +
           '<div class="sb-bar"><div class="sb-fill" style="width:' + clamp(r[2] * 2, 0, 100) + '%;background:' + PARTY_COLORS[r[0]] + '"></div></div></div>';
    }
    return h;
  }


  // ---------- the right-hand panel: support by class ----------
  var rightTab = 'classes';
  var openClass = {};
  var PARTY_LABEL = {bol: 'Bolsheviks', lsr: 'Left SRs', sr: 'SRs', men: 'Mensheviks', kad: 'Kadets', pop: 'Popular Socialists, Trudoviks',
                     nat: 'National parties', oth: 'Anarchists and others'};
  function arenaName(Q) { return Q.phase <= 1 ? 'Congress of Soviets' : (Q.phase === 2 ? 'Constituent Assembly' : 'City soviets'); }
  function youLabel(Q) { return Q.player_party === 'lsr' && !Q.lsr_split ? 'Left SRs (on SR lists)' : (Q.pname || ''); }

  function renderClasses(Q) {
    var cs = window.RO.classSupport(Q);
    var color = PARTY_COLORS[Q.player_slot] || '#7a5a2b';
    var h = '<div class="sb-section">Support by class</div><div class="sb-note">' + esc(youLabel(Q)) + ' – ' + arenaName(Q) + ', projected. Click a class for all parties.</div>';
    var order = ['workers', 'railway', 'soldiers', 'peasants', 'smallbiz', 'bureaucrats', 'intelligentsia', 'bigbiz', 'nations'];
    var byId = {};
    cs.forEach(function(c) { byId[c.id] = c; });
    order.forEach(function(id) {
      var c = byId[id];
      var lead = null, best = -1;
      Object.keys(c.rows).forEach(function(p) { if (c.rows[p] > best && !(p === 'lsr' && !Q.lsr_split)) { best = c.rows[p]; lead = p; } });
      var leadTxt = (lead === Q.player_slot) ? 'you lead' : 'leads: ' + PARTY_LABEL[lead] + ' ' + Math.round(best) + '%';
      h += '<div class="rs-class" data-id="' + id + '"><div class="sb-label"><span>' + esc(c.name) + '</span><span class="sb-word">' + Math.round(c.you) + '%</span></div>' +
           '<div class="sb-bar"><div class="sb-fill" style="width:' + clamp(c.you, 0, 100) + '%;background:' + color + '"></div></div>' +
           '<div class="rs-meta">' + (c.share < 1 ? '<1' : Math.round(c.share)) + '% of the electorate · ' + esc(leadTxt) + '</div>';
      if (openClass[id]) {
        h += '<div class="rs-detail">';
        var keys = Object.keys(c.rows).filter(function(p) { return !(p === 'lsr' && !Q.lsr_split); }).sort(function(a, b) { return c.rows[b] - c.rows[a]; });
        keys.forEach(function(p) {
          var mine = (p === Q.player_slot);
          h += '<div class="sb-row' + (mine ? ' mine' : '') + '"><div class="sb-label"><span>' + esc(PARTY_LABEL[p]) + '</span><span class="sb-word">' + Math.round(c.rows[p]) + '%</span></div>' +
               '<div class="sb-bar"><div class="sb-fill" style="width:' + clamp(c.rows[p] * 1.4, 0, 100) + '%;background:' + PARTY_COLORS[p] + '"></div></div></div>';
        });
        h += '</div>';
      }
      h += '</div>';
    });
    return h;
  }

  function renderPopularity(Q) {
    var pops = window.RO.popularity(Q);
    var color = PARTY_COLORS[Q.player_slot] || '#7a5a2b';
    var cur = Q.phase <= 1 ? 'soviets' : (Q.phase === 2 ? 'assembly' : 'provincial');
    var now = null;
    pops.forEach(function(p) { if (p.arena === cur) { now = p; } });
    var h = '<div class="sb-section">Popularity</div>';
    if (now) {
      var trend = '';
      if (prevTurnSnap && prevTurnSnap.player_poll !== undefined) {
        var d = Math.round(now.you) - Math.round(prevTurnSnap.player_poll);
        if (d !== 0) { trend = ' <span class="sb-arrow ' + (d > 0 ? 'good' : 'bad') + '">' + (d > 0 ? '▲' : '▼') + Math.abs(d) + '</span>'; }
      }
      h += '<div class="rs-big">' + Math.round(now.you) + '%' + trend + '<small>' + esc(youLabel(Q)) + ' · ' + esc(now.name) + '</small></div>';
      h += '<div class="sb-note" style="text-align:center">Ranked ' + now.rank + (now.rank === 1 ? 'st' : (now.rank === 2 ? 'nd' : (now.rank === 3 ? 'rd' : 'th'))) + ' of the parties</div>';
    }
    h += '<div class="sb-section">In every arena</div>';
    pops.forEach(function(p) {
      h += '<div class="sb-row"><div class="sb-label"><span>' + esc(p.name) + '</span><span class="sb-word">' + Math.round(p.you) + '% · rank ' + p.rank + '</span></div>' +
           '<div class="sb-bar"><div class="sb-fill" style="width:' + clamp(p.you * 2, 0, 100) + '%;background:' + color + '"></div></div></div>';
    });
    h += '<div class="sb-note">The soviets favour the towns and the soldiers, the dumas the propertied classes, the Assembly the villages.</div>';
    h += '<div class="sb-section">Members and resources</div><table class="sb-kv"><tr><td>Members</td><td>' + members(num(Q.members)) + '</td></tr><tr><td>Resources</td><td>' + Math.round(num(Q.resources)) + '</td></tr></table>';
    return h;
  }

  // ---------- the Parliament tab: the parliament as elected, or as it would be if it voted today ----------
  // parlMode: null shows the elected body while it still sits, and the projection otherwise
  var parlArena = null, parlMode = null, panelRec = null;
  var PARL_ARENAS = [['soviets', 'Soviets'], ['assembly', 'Assembly'], ['provincial', 'City soviets'], ['dumas', 'City dumas']];
  // the last election recorded for each arena, and whether that body still sits (the First Congress gave way to the Second in November 1917)
  var ELECTED = {
    soviets: {key: 'parl_congress', sits: function(Q) { return num(Q.dix) < 20; }},
    assembly: {key: 'parl_assembly', sits: function(Q) { return Q.assembly_survives !== 0; }},
    provincial: {key: 'parl_spring', sits: function() { return true; }}
  };

  function renderParliamentTab(Q) {
    if (!parlArena) { parlArena = window.RO.currentArena(Q); }
    var h = '<div class="sb-section">Parliament</div><div class="pp-pills">';
    PARL_ARENAS.forEach(function(a) {
      h += '<button class="pp-pill' + (a[0] === parlArena ? ' active' : '') + '" data-arena="' + a[0] + '">' + a[1] + '</button>';
    });
    h += '</div>';
    var el = ELECTED[parlArena], elected = el ? (Q[el.key] || null) : null, sits = !!(elected && el.sits(Q));
    var proj = window.RO.projectParliament(Q, parlArena);
    var showElected = !!elected && (parlMode === 'elected' || (parlMode === null && sits));
    panelRec = showElected ? elected : proj;
    if (elected) {
      h += '<div class="pp-pills"><button class="pp-pill pp-mode' + (showElected ? ' active' : '') + '" data-mode="elected">' + (sits ? 'As elected' : 'Last elected') + '</button>' +
           '<button class="pp-pill pp-mode' + (!showElected ? ' active' : '') + '" data-mode="projected">If it voted today</button></div>';
    }
    h += '<div class="parliament pp-chart"></div>';
    var rec = panelRec, mine = null, i;
    for (i = 0; i < rec.rows.length; i++) { if (rec.rows[i][0] === Q.player_slot) { mine = rec.rows[i]; } }
    var maj = Math.floor(rec.total / 2) + 1;
    var youSeats = mine ? mine[2] : 0;
    if (Q.player_slot === 'lsr' && !Q.lsr_split) { youSeats = rec.lsrIn; }
    h += '<div class="pp-sum">' + esc(youLabel(Q)) + ': <b>' + youSeats + '</b> of ' + rec.total + ' seats (majority ' + maj + ')</div>';
    var sorted = rec.rows.slice().sort(function(a, b) { return b[2] - a[2]; });
    if (sorted.length && sorted[0][2] < maj) {
      h += '<div class="sb-note">No party has a majority. The largest, ' + esc(PARTY_SHORT[sorted[0][0]]) + ', holds ' + sorted[0][2] + '.</div>';
    } else if (sorted.length) {
      h += '<div class="sb-note">' + esc(PARTY_SHORT[sorted[0][0]]) + ' hold a majority.</div>';
    }
    if (showElected) {
      h += '<div class="sb-note">' + esc(rec.title) + (sits ? ', as elected.' : ', as elected. It no longer sits.') + '</div>';
    }
    if (!showElected) {
      h += '<div class="sb-note">A projection: what the ' + esc(rec.title) + ' would look like if the electorate voted today. It moves every turn.</div>';
    }
    return h;
  }

  function drawPanelParliament() {
    var el = $('#support_panel .pp-chart');
    if (!el.length || !panelRec) { return; }
    var Q = shown();
    drawParliament(el[0], panelRec, Q, {width: Math.max(200, ($('#support_panel').width() || 240) - 16), still: true});
  }

  // ---------- the Opposition tab: the camps that answer your policies ----------
  function antWord(a) { return a < 20 ? 'Calm' : (a < 40 ? 'Uneasy' : (a < 70 ? 'Hostile' : 'On the brink')); }
  function renderOpposition(Q, camps) {
    var h = '<div class="sb-section">Opposition</div><div class="sb-note">The camps that answer your policies. At ' + window.RO.SANCTION_AT + ' hostility they try to sanction you; at ' + window.RO.REVOLT_AT + ' they take up arms. A camp also needs the strength to act: under ' + window.RO.ACT_FROM + ' it only grumbles, and it needs ' + window.RO.ARMS_AT + ' to take up arms.</div>';
    if (!camps.length) {
      return h + '<div class="sb-note">' + (Q.bol_regime ? 'The Bolsheviks hold power: the Kadets are banned, the generals are fighting the Civil War, and the open politics of 1917 is over. The camps no longer answer your policies; the Cheka does.' : 'No camp is organised against you now.') + '</div>';
    }
    var AT = window.RO.STRIKE_AT, st = Math.round(window.RO.strength(Q)), stBol = Math.round(window.RO.strength(Q, 'bol'));
    var hasBol = camps.some(function(c) { return c.id === 'bol'; });
    h += '<div class="opp-camp"><div class="sb-label"><span>Your strength</span><span class="sb-word">' + st + (st >= AT ? ' · enough to strike' : ' · too weak to strike') + '</span></div>' +
         '<div class="sb-bar opp-bar"><div class="sb-fill" style="width:' + clamp(st * 2, 0, 100) + '%;background:#4a6a8a"></div><i class="opp-tick" style="left:' + (2 * AT) + '%"></i></div>' +
         '<div class="rs-meta">From your allies, the militia, the army, your resources and the soviets behind you. At ' + AT + ' you can pass an unpopular law and break its opponents by force.' +
         (hasBol && stBol !== st ? ' Against the Bolsheviks your alliance with them does not count: there your strength is ' + stBol + (stBol >= AT ? '.' : ', too weak to strike.') : '') + '</div></div>';
    camps.forEach(function(c) {
      var a = Math.round(c.ant), objects = c.why.filter(function(w) { return w.s > 0; }).slice(0, 3);
      var likes = c.why.filter(function(w) { return w.s < 0; }).slice(0, 1);
      h += '<div class="opp-camp"><div class="sb-label"><span>' + esc(c.name) + '</span><span class="sb-word">' + antWord(a) + ' · ' + a + '</span></div>' +
           '<div class="sb-bar opp-bar"><div class="sb-fill" style="width:' + clamp(a, 0, 100) + '%;background:#9a3b2e"></div>' +
           '<i class="opp-tick" style="left:' + window.RO.SANCTION_AT + '%"></i><i class="opp-tick" style="left:' + window.RO.REVOLT_AT + '%"></i></div>';
      var pw = Math.round(c.power);
      h += '<div class="rs-meta">Its strength: ' + pw + ' · ' + (!c.canAct ? 'too weak to act, it can only grumble' : (!c.canArm ? 'strong enough to sanction you, not to take up arms' : 'strong enough to take up arms')) + '.</div>';
      if ((c.id === 'bol' ? stBol : st) >= AT) { h += '<div class="rs-meta">Chance to break it by force: ' + Math.floor(c.odds * 100) + '%' + (c.odds < 0.45 ? ' (a law\'s force option leaves it alone below 45%)' : '') + '.</div>'; }
      if (c.pending) { h += '<div class="rs-meta opp-alert">' + (c.pending === 2 ? 'An uprising is under way.' : 'Sanctions are coming.') + '</div>'; }
      else if (c.cooling) { h += '<div class="rs-meta">It has just acted, and is regrouping.</div>'; }
      if (objects.length) { h += '<div class="rs-meta">Objects to: ' + objects.map(function(w) { return esc(w.t); }).join('; ') + '.</div>'; }
      else { h += '<div class="rs-meta">Has no quarrel with your policies for now.</div>'; }
      if (likes.length) { h += '<div class="rs-meta">Likes: ' + esc(likes[0].t) + '.</div>'; }
      h += '</div>';
    });
    h += '<div class="sb-note">Hostility moves towards what each camp objects to in your policies (the Cabinet card, the land committees, the decrees). It eases when you give way, and it fades slowly as old grievances grow stale; a new offence rekindles it.</div>';
    return h;
  }

  function oppositionOf(Q) { try { return window.RO.opposition(Q); } catch (e) { return []; } }
  function hottest(opp) { var h = 0; opp.forEach(function(c) { h = Math.max(h, c.ant); }); return h; }

  // opp: the camps from RO.opposition, when the caller has them already
  function renderRight(opp) {
    var Q = shown();
    var side = $('#support_sidebar');
    if (!Q || Q.started !== 1 || !window.RO || sceneId().indexOf('root.') === 0) { side.hide(); return; }
    side.show();
    var html;
    panelRec = null;
    if (rightTab === 'popularity') { html = renderPopularity(Q); }
    else if (rightTab === 'parliament') { html = renderParliamentTab(Q); }
    else if (rightTab === 'opposition') { html = renderOpposition(Q, opp = opp || oppositionOf(Q)); }
    else { html = renderClasses(Q); }
    $('#support_panel').empty().append('<div class="sb">' + html + '</div>');
    if (rightTab === 'parliament') { drawPanelParliament(); }
    $('#rt_opp').toggleClass('alert', hottest(opp || oppositionOf(Q)) >= window.RO.SANCTION_AT);
  }
  $(document).on('click', '.pp-pill:not(.pp-mode)', function() { parlArena = $(this).data('arena'); parlMode = null; renderRight(); });
  $(document).on('click', '.pp-mode', function() { parlMode = $(this).data('mode'); renderRight(); });
  window.changeRightTab = function(tab, btn) {
    rightTab = tab;
    $('#support_sidebar .tab_button').removeClass('active');
    $('#' + btn).addClass('active');
    renderRight();
  };
  // On a phone the two side panels are drawers: Status on the left, Support and parliament on the right.
  function phone() { return window.innerWidth <= 900; }
  window.closeDrawers = function() { $('body').removeClass('show-status show-support'); return false; };
  window.toggleStatus = function() {
    var open = $('body').hasClass('show-status');
    window.closeDrawers();
    if (!open) { $('body').addClass('show-status'); }
    return false;
  };
  window.toggleSupport = function() {
    if (phone()) {
      var open = $('body').hasClass('show-support');
      window.closeDrawers();
      if (!open) { $('body').addClass('show-support'); }
    } else if (window.innerWidth <= 1200) { $('body').toggleClass('show-support'); }
    else { $('body').toggleClass('hide-support'); }
    renderRight();
    return false;
  };
  $(document).on('keydown', function(ev) { if (ev.key === 'Escape') { window.closeDrawers(); } });

  // the bar at the top of a phone screen: the date and the two numbers that matter, and a flag on Support when a camp is angry
  function renderMobileBar(Q, started, opp) {
    $('body').toggleClass('in-game', !!started);
    if (!started) { return; }
    $('#mb_summary').html('<b>' + esc(dateText(Q)) + '</b><span>Res ' + Math.round(num(Q.resources)) + ' · ' + Math.round(num(Q.members)) + 'k members</span>');
    $('#mb_support').toggleClass('alert', hottest(opp) >= window.RO.SANCTION_AT);
  }

  // on a touch screen there is no hover: show each card's subtitle under its name
  function cardSubtitles() {
    $('#content li.card-in-hand, #content li.pinned-card').each(function() {
      var li = $(this), tip = li.find('.card-tooltip').first();
      if (tip.length && !li.find('.card-sub').length) { li.append($('<span class="card-sub"></span>').text(tip.text())); }
    });
  }

  $(document).on('click', '.rs-class', function() {
    var id = $(this).data('id');
    openClass[id] = !openClass[id];
    renderRight();
  });

  var previousUpdate = window.updateSidebar;
  // The engine shows every scene it passes through (post_event, then an event or the main page), and each calls
  // onDisplayContent: the derived numbers are refreshed at once, so the "what changed" chips stay exact, but the two
  // panels are drawn once, after the click has finished.
  var sidebarTimer = null;
  function drawSidebar() {
    sidebarTimer = null;
    var Q = shown();
    if (!Q || Q.started !== 1 || !window.RO || sceneId().indexOf('root.') === 0) { return; }
    var opp = oppositionOf(Q);
    renderMobileBar(Q, true, opp);
    var html;
    switch (window.statusTab) {
      case 'status.politics': html = renderParties(Q); break;
      case 'status.paramilitaries': html = renderCurrents(Q); break;
      case 'status.polls': html = renderSupport(Q); break;
      default: html = renderMain(Q);
    }
    $('#qualities').empty().append('<div class="sb">' + html + '</div>');
    renderRight(opp);
  }
  window.updateSidebar = function() {
    var Q = qualities();
    if (!Q || Q.started !== 1 || !window.RO || sceneId().indexOf('root.') === 0) {
      clearTimeout(sidebarTimer); sidebarTimer = null;
      $('#stats_sidebar').hide();
      $('#support_sidebar').hide();
      renderMobileBar(Q || {}, false);
      return;
    }
    $('#stats_sidebar').show();
    if (!sidebarTimer) { sidebarTimer = setTimeout(drawSidebar, 0); }
  };

  // ---------- what did that choice change? ----------
  var TRACK = [
    ['bread', 'Bread supply', true, 1], ['ruble', 'The ruble', true, 1], ['war_weariness', 'War weariness', false, 1],
    ['army_discipline', 'Army discipline', true, 1], ['land_pressure', 'Land pressure', false, 1],
    ['bolshevik', 'Bolshevik strength', false, 1], ['right_threat', 'Threat from the Right', false, 1],
    ['soviet_democracy', 'Soviet democracy', true, 1], ['repression', 'Repression', false, 1],
    ['resources', 'Resources', true, 1], ['white_front', 'The front', false, 1],
    ['ant_kad', 'Kadet hostility', false, 1], ['ant_gen', 'Hostility of the generals', false, 1], ['ant_bol', 'Bolshevik hostility', false, 1]
  ];
  var BOOSTS = [['workers', "Workers' support"], ['soldiers', "Soldiers' support"], ['peasants', "Peasants' support"],
                ['middle', "Middle strata's support"], ['railway', "Railwaymen's support"], ['nations', "Minorities' support"]];

  function snapshot(Q) {
    var s = {};
    var i;
    for (i = 0; i < TRACK.length; i++) { s[TRACK[i][0]] = num(Q[TRACK[i][0]]); }
    for (i = 0; i < BOOSTS.length; i++) { s['boost_' + BOOSTS[i][0]] = num(Q['boost_' + BOOSTS[i][0]]); }
    ['rel_ally', 'rel_lsr', 'rel_bol', 'rel_kad', 'members', 'dissent', 'legality', 'ally_lvl', 'ally_lsr', 'ally_bol', 'player_poll'].forEach(function(k) { s[k] = num(Q[k]); });
    (Q.factions || []).forEach(function(f) { s[f + '_strength'] = num(Q[f + '_strength']); });
    return s;
  }
  function signed(d) { return (d > 0 ? '+' : '−') + Math.abs(d); }
  function chip(text, good) { return '<span class="eff ' + (good === null ? 'neutral' : (good ? 'good' : 'bad')) + '">' + text + '</span>'; }

  function deltas(before, Q) {
    var out = [], i, d, k;
    for (i = 0; i < TRACK.length; i++) {
      k = TRACK[i][0];
      d = Math.round(num(Q[k])) - Math.round(before[k]);
      if (d !== 0 && Math.abs(num(Q[k]) - before[k]) >= 0.5) { out.push(chip(esc(TRACK[i][1]) + ' ' + signed(d), (d > 0) === TRACK[i][2])); }
    }
    for (i = 0; i < BOOSTS.length; i++) {
      k = 'boost_' + BOOSTS[i][0];
      d = num(Q[k]) - before[k];
      if (Math.abs(d) >= 1) { out.push(chip(esc(BOOSTS[i][1]) + ' ' + signed(Math.round(d)), d > 0)); }
    }
    var rels = [['rel_ally', Q.partner_name], ['rel_lsr', thirdLabel(Q)], ['rel_bol', 'Bolsheviks'], ['rel_kad', 'Kadets']];
    for (i = 0; i < rels.length; i++) {
      d = Math.round(num(Q[rels[i][0]])) - Math.round(before[rels[i][0]]);
      if (d !== 0) { out.push(chip('Relations with ' + esc(rels[i][1]) + ' ' + signed(d), d > 0)); }
    }
    d = Math.round(num(Q.dissent) * 100) - Math.round(before.dissent * 100);
    if (d !== 0) { out.push(chip('Party dissent ' + signed(d), d < 0)); }
    d = Math.round(num(Q.members)) - Math.round(before.members);
    if (d !== 0) { out.push(chip('Members ' + (d > 0 ? '+' : '−') + members(Math.abs(d)), d > 0)); }
    (Q.factions || []).forEach(function(f) {
      var ds = Math.round(num(Q[f + '_strength']) - before[f + '_strength']);
      if (Math.abs(ds) >= 3) { out.push(chip(esc(Q['flabel_' + f] || f) + (ds > 0 ? ' stronger' : ' weaker'), null)); }
    });
    var lv = Math.round(num(Q.legality)), lvb = Math.round(before.legality);
    if (lv !== lvb) { out.push(chip('Legal status: ' + LEGALITY[clamp(lv, 0, 3)], lv > lvb)); }
    var alls = [['ally_lvl', Q.partner_name], ['ally_lsr', thirdLabel(Q)], ['ally_bol', 'Bolsheviks']];
    for (i = 0; i < alls.length; i++) {
      var a = Math.round(num(Q[alls[i][0]])), ab = Math.round(before[alls[i][0]]);
      if (a !== ab) { out.push(chip('Alliance with ' + esc(alls[i][1]) + ': ' + ALLIANCE[clamp(a, 0, 3)], a > ab)); }
    }
    return out;
  }

  var lastSnap = null;
  function quietScene(id) {
    return id === 'root' || id.indexOf('root.') === 0 || id === 'main' || id.indexOf('main.') === 0 || id.indexOf('post_event') === 0 ||
           id === 'status' || id.indexOf('status.') === 0 || id.indexOf('library') === 0 || id.indexOf('credits') === 0 ||
           id === 'easy_discard' || id.indexOf('game_over') === 0;
  }
  function showEffects() {
    var Q = shown();
    if (!Q || Q.started !== 1) { lastSnap = null; turnSnap = null; prevTurnSnap = null; return; }
    var id = sceneId();
    var now = snapshot(Q);
    if (lastSnap && !quietScene(id)) {
      var chips = deltas(lastSnap, Q);
      if (chips.length) {
        var box = $('<div class="effects"><span class="effects-title">What changed</span> ' + chips.join(' ') + '</div>');
        $('#content').append(box);
      }
    }
    lastSnap = now;
    // arrows in the sidebar compare with the start of the previous turn
    if (id === 'main' || id.indexOf('main.') === 0) {
      prevTurnSnap = turnSnap; turnSnap = now;
    }
  }


  // ---------- the parliament chart ----------
  // A placeholder <div class="parliament" data-name="assembly"> in an event's text is replaced by a hemicycle of
  // seats in party colours, from the record that RO.recordParliament stored in Q.parl_<name>.
  var PARTY_SHORT = {bol: 'Bolsheviks', lsr: 'Left SRs', sr: 'SRs', men: 'Mensheviks', kad: 'Kadets', pop: 'Popular Socialists and Trudoviks',
                     nat: 'National parties', oth: 'Anarchists and others'};

  function hemicycle(total) {
    // rows of seats between an inner and an outer radius, in proportion to the length of each arc
    var rows = Math.max(3, Math.round(Math.sqrt(total / 2.6)));
    var r0 = 0.38, radii = [], sum = 0, i, j;
    for (i = 0; i < rows; i++) { radii.push(r0 + (1 - r0) * (i + 0.5) / rows); sum += radii[i]; }
    var counts = [], placed = 0;
    for (i = 0; i < rows; i++) { counts.push(Math.round(total * radii[i] / sum)); placed += counts[i]; }
    i = rows - 1;
    while (placed !== total) { counts[i] += (placed < total ? 1 : -1); placed += (placed < total ? 1 : -1); i = (i - 1 + rows) % rows; }
    var seats = [];
    for (i = 0; i < rows; i++) {
      for (j = 0; j < counts[i]; j++) {
        var th = Math.PI * (1 - (j + 0.5) / counts[i]);
        seats.push({a: th, r: radii[i], x: radii[i] * Math.cos(th), y: radii[i] * Math.sin(th)});
      }
    }
    seats.sort(function(p, q) { return (q.a - p.a) || (p.r - q.r); });
    var gap = (1 - r0) / rows, spacing = gap;
    for (i = 0; i < rows; i++) { spacing = Math.min(spacing, Math.PI * radii[i] / counts[i]); }
    return {seats: seats, dot: spacing * 0.43};
  }

  // The seats are drawn by d3-parliament (the library the original game used); if d3 is missing, a plain SVG fallback is drawn.
  function drawParliament(el, rec, Q, opts) {
    opts = opts || {};
    var i;
    var legendHtml = '<div class="parl-legend">';
    var rows = rec.rows.slice().sort(function(a, b) { return b[2] - a[2]; });
    for (i = 0; i < rows.length; i++) {
      var q = rows[i][0], mine = (q === Q.player_slot);
      var name = PARTY_SHORT[q] + (q === 'sr' && rec.lsrIn ? ' (with the Left SRs)' : '');
      legendHtml += '<span class="parl-key' + (mine ? ' mine' : '') + '"><i style="background:' + PARTY_COLORS[q] + '"></i>' + esc(name) + ' <b>' + rows[i][2] + '</b> <small>' + (Math.round(rows[i][1] * 10) / 10) + '%</small></span>';
    }
    legendHtml += '</div>';
    var caption = '<div class="parl-caption">' + rec.total + (rec.total === 100 ? ' points of the vote' : ' seats') + ' · majority ' + (Math.floor(rec.total / 2) + 1) + '</div>';
    var width = opts.width || Math.max(220, Math.min(500, $('#content').width() - 30));
    if (window.d3 && window.d3.parliament) {
      $(el).html((opts.still ? '' : '<div class="parl-title">' + esc(rec.title) + '</div>') + '<svg class="parl-svg" style="width:' + width + 'px;height:' + Math.round(width / 2 + 6) + 'px"></svg>' + caption + legendHtml).attr('data-done', '1');
      var data = rec.rows.map(function(r) {
        return {id: r[0], name: PARTY_SHORT[r[0]], legend: PARTY_SHORT[r[0]], seats: r[2], color: PARTY_COLORS[r[0]]};
      });
      var parliament = window.d3.parliament();
      parliament.width(width).height(width).innerRadiusCoef(0.4);
      parliament.enter.fromCenter(!opts.still).smallToBig(!opts.still);
      parliament.exit.toCenter(false).bigToSmall(true);
      window.d3.select($(el).find('svg.parl-svg')[0]).datum(data).call(parliament);
      return;
    }
    // fallback: our own hemicycle
    var layout = hemicycle(rec.total), W = 480, H = 262, cx = W / 2, cy = H - 22, R = 215;
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(rec.title) + '">';
    var idx = 0, k;
    for (i = 0; i < rec.rows.length; i++) {
      var p = rec.rows[i][0], n = rec.rows[i][2];
      for (k = 0; k < n && idx < layout.seats.length; k++, idx++) {
        var st = layout.seats[idx];
        svg += '<circle cx="' + (cx + st.x * R).toFixed(1) + '" cy="' + (cy - st.y * R).toFixed(1) + '" r="' + (layout.dot * R).toFixed(1) + '" fill="' + PARTY_COLORS[p] + '"/>';
      }
    }
    svg += '</svg>';
    $(el).html('<div class="parl-title">' + esc(rec.title) + '</div>' + svg + caption + legendHtml).attr('data-done', '1');
  }

  function renderParliaments() {
    var Q = qualities();
    if (!Q) { return; }
    $('#content .parliament:not([data-done])').each(function() {
      var rec = Q['parl_' + $(this).data('name')];
      if (rec) { drawParliament(this, rec, Q); }
    });
  }


  // ---------- the ending recap: the run in review ----------
  // Reads the record the model keeps (Q.hist, Q.laws_log, Q.break_log, Q.parl_*) and draws it on the last page.
  var MONTH_SHORT = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function dixText(dix) {
    var y = 1917 + Math.floor(dix / 24), m = Math.floor((dix % 24) / 2) + 1;
    return MONTH_SHORT[m] + ' ' + y;
  }
  var STYLE_WORD = {slow: 'phased in', decree: 'by decree', force: 'by force'};
  var CAMP_SHORT = {kad: 'the Kadets', gen: 'the generals', bol: 'the Bolsheviks'};

  function recapChart(el, hist, Q) {
    if (!window.d3 || hist.length < 2) { return; }
    var d3 = window.d3, W = Math.max(260, Math.min(520, $('#content').width() - 20)), H = Math.round(W * 0.55);
    var m = {t: 10, r: 10, b: 26, l: 30};
    var x = d3.scaleLinear().domain([hist[0][0], hist[hist.length - 1][0]]).range([m.l, W - m.r]);
    var y = d3.scaleLinear().domain([0, 100]).range([H - m.b, m.t]);
    var series = [
      {i: 1, name: 'Your support', color: PARTY_COLORS[Q.player_slot] || '#7a5a2b', width: 3},
      {i: 2, name: 'Bolshevik strength', color: '#b3261e', width: 1.8},
      {i: 3, name: 'Threat from the Right', color: '#6b5a45', width: 1.8},
      {i: 4, name: 'Soviet democracy', color: '#5f8f4e', width: 1.8, dash: '4 3'}
    ];
    var svg = d3.select(el).append('svg').attr('class', 'recap-svg').attr('viewBox', '0 0 ' + W + ' ' + H).attr('width', W).attr('height', H);
    var years = [];
    for (var yr = 1917; yr <= 1922; yr++) { var dx = (yr - 1917) * 24; if (dx >= hist[0][0] && dx <= hist[hist.length - 1][0]) { years.push(dx); } }
    svg.append('g').attr('transform', 'translate(0,' + (H - m.b) + ')').call(d3.axisBottom(x).tickValues(years).tickFormat(function(d) { return 1917 + d / 24; }));
    svg.append('g').attr('transform', 'translate(' + m.l + ',0)').call(d3.axisLeft(y).ticks(4));
    series.forEach(function(s) {
      var line = d3.line().x(function(r) { return x(r[0]); }).y(function(r) { return y(Math.max(0, Math.min(100, r[s.i]))); });
      svg.append('path').datum(hist).attr('fill', 'none').attr('stroke', s.color).attr('stroke-width', s.width)
        .attr('stroke-dasharray', s.dash || null).attr('d', line);
    });
    var key = '<div class="recap-key">' + series.map(function(s) {
      return '<span><i style="background:' + s.color + '"></i>' + esc(s.name) + '</span>';
    }).join('') + '</div>';
    $(el).append(key);
  }

  function bestElection(Q) {
    var best = null;
    Object.keys(Q).forEach(function(k) {
      if (k.indexOf('parl_') !== 0 || !Q[k] || !Q[k].rows) { return; }
      var rec = Q[k], seats = 0;
      rec.rows.forEach(function(r) { if (r[0] === Q.player_slot) { seats = r[2]; } });
      if (Q.player_slot === 'lsr' && !Q.lsr_split && rec.lsrIn) { seats = rec.lsrIn; }
      var share = seats / rec.total;
      if (!best || share > best.share) { best = {title: rec.title, seats: seats, total: rec.total, share: share}; }
    });
    return best;
  }

  function renderRecap() {
    var Q = qualities();
    if (!Q) { return; }
    $('#content .recap:not([data-done])').each(function() {
      var el = this, hist = Q.hist || [], laws = Q.laws_log || [], breaks = Q.break_log || [];
      $(el).attr('data-done', '1');
      var h = '<div class="recap-title">Your revolution in review</div><div class="recap-chart"></div><div class="recap-tiles">';
      var tile = function(big, small) { h += '<div class="recap-tile"><b>' + big + '</b><small>' + small + '</small></div>'; };
      if (hist.length) {
        var peak = hist[0];
        hist.forEach(function(r) { if (r[1] > peak[1]) { peak = r; } });
        var last = hist[hist.length - 1], memPeak = 0;
        hist.forEach(function(r) { memPeak = Math.max(memPeak, r[5]); });
        tile(Math.round(peak[1]) + '%', 'peak support, ' + dixText(peak[0]));
        tile(Math.round(last[1]) + '%', 'support at the end');
        tile(members(memPeak), 'members at the peak');
      }
      var best = bestElection(Q);
      if (best) { tile(best.seats + ' of ' + best.total, 'best result: ' + esc(best.title.replace(/:.*$/, ''))); }
      tile(String(hist.length), 'turns played');
      h += '</div>';
      // laws
      var by = {slow: 0, decree: 0, force: 0};
      laws.forEach(function(l) { by[l[2]] = (by[l[2]] || 0) + 1; });
      h += '<div class="recap-sec"><div class="sb-section">Contested measures</div>';
      if (!laws.length) { h += '<p class="recap-note">The party took no measure that its opponents contested.</p>'; }
      else {
        h += '<p class="recap-note">' + laws.length + ' contested measure' + (laws.length === 1 ? '' : 's') + ': ' + by.slow + ' phased in, ' + by.decree + ' by decree, ' + by.force + ' by force.</p><ul class="recap-list">';
        laws.slice(-8).forEach(function(l) { h += '<li><span>' + dixText(l[0]) + '</span> ' + esc(l[1]) + ' <em>(' + STYLE_WORD[l[2]] + ')</em></li>'; });
        h += '</ul>';
      }
      h += '</div>';
      // the opposition
      var faced = (Q.opp_kad_n || 0) + (Q.opp_gen_n || 0) + (Q.opp_bol_n || 0);
      var won = breaks.filter(function(b) { return b[2]; }).length;
      h += '<div class="recap-sec"><div class="sb-section">The opposition</div><p class="recap-note">';
      h += faced ? ('The party faced ' + faced + ' sanction' + (faced === 1 ? '' : 's') + ' or revolt' + (faced === 1 ? '' : 's') + ' (the Kadets ' + (Q.opp_kad_n || 0) + ', the generals ' + (Q.opp_gen_n || 0) + ', the Bolsheviks ' + (Q.opp_bol_n || 0) + ').') : 'No camp ever moved against the party.';
      if (breaks.length) {
        h += ' It tried to break its opponents ' + breaks.length + ' time' + (breaks.length === 1 ? '' : 's') + ', and succeeded ' + won + ' time' + (won === 1 ? '' : 's') + ':';
        h += '</p><ul class="recap-list">';
        breaks.slice(-6).forEach(function(b) { h += '<li><span>' + dixText(b[0]) + '</span> ' + CAMP_SHORT[b[1]] + ', ' + (b[2] ? 'broken' : 'not broken') + '</li>'; });
        h += '</ul>';
      } else { h += '</p>'; }
      h += '</div>';
      $(el).html(h);
      recapChart($(el).find('.recap-chart')[0], hist, Q);
    });
  }



  // ---------- achievements: the gallery, and a notice when one is earned ----------
  // The list is RO.ACHIEVEMENTS; the engine keeps the earned ones in localStorage across games (state.achievements).
  var KIND_WORD = {loss: 'A loss', historical: 'The historical ending', win: 'A win', best: 'The best ending'};
  var PARTY_ONLY = {menshevik: 'Mensheviks', sr: 'SRs', lsr: 'Left SRs'};
  function earnedAchievements() { var e = engine(); return (e && e.state && e.state.achievements) || {}; }
  function achItem(a, got, fresh) {
    var note = [];
    if (a.kind) { note.push(KIND_WORD[a.kind]); }
    if (a.party) { note.push(PARTY_ONLY[a.party] + ' only'); }
    return '<li class="ach ' + (got ? 'got' : 'locked') + (a.kind ? ' kind-' + a.kind : '') + '">' +
      (fresh ? '<span class="ach-new">New</span>' : '') + '<b>' + esc(a.title) + '</b><small>' + esc(a.desc) +
      (note.length ? ' <em>(' + esc(note.join(', ')) + ')</em>' : '') + '</small></li>';
  }
  function renderAchievements() {
    var box = $('#content .achievements:not([data-done])');
    if (!box.length || !window.RO || !window.RO.ACHIEVEMENTS) { return; }
    var Q = qualities() || {}, have = earnedAchievements(), list = window.RO.ACHIEVEMENTS;
    var thisGame = Q.started === 1 && Q.game_over === 1;
    var count = list.filter(function(a) { return have[a.id]; }).length;
    var section = function(title, items) {
      var n = items.filter(function(a) { return have[a.id]; }).length;
      return '<div class="sb-section">' + title + ' (' + n + ' of ' + items.length + ')</div><ul class="ach-grid">' +
        items.map(function(a) { return achItem(a, !!have[a.id], thisGame && Q['game_achievement_' + a.id] === 1); }).join('') + '</ul>';
    };
    var h = '<div class="ach-progress"><b>' + count + '</b> of ' + list.length + ' earned' +
      '<div class="ach-bar"><i style="width:' + Math.round(100 * count / list.length) + '%"></i></div></div>';
    h += section('Endings', list.filter(function(a) { return a.ending; }));
    h += section('Deeds', list.filter(function(a) { return !a.ending; }));
    h += '<p class="recap-note"><small>Achievements are kept in this browser, across games.</small></p>';
    box.attr('data-done', '1').html(h);
  }
  var toastQueue = [], toastTimer = null;
  function showAchievementToast() {
    toastTimer = null;
    if (!toastQueue.length) { return; }
    var names = toastQueue.splice(0, toastQueue.length);
    var el = $('#ach_toast');
    if (!el.length) { el = $('<div id="ach_toast" class="ach-toast" role="status" aria-live="polite"></div>').appendTo('body'); }
    el.html((names.length === 1 ? 'Achievement: ' : names.length + ' achievements: ') + names.map(function(n) { return '<b>' + esc(n) + '</b>'; }).join(', '));
    el.addClass('show');
    clearTimeout(el.data('hide'));
    el.data('hide', setTimeout(function() { el.removeClass('show'); }, 3500 + 700 * Math.min(names.length, 6)));
  }
  // the engine is made by core.js once the page has loaded: wrap its achieve() the first time it is there
  function wrapAchieve() {
    var e = engine(), proto = e && Object.getPrototypeOf(e);
    if (!proto || !proto.achieve || proto.achieve.roWrapped) { return; }
    var original = proto.achieve;
    proto.achieve = function(name) {
      var fresh = !(this.state && this.state.achievements && this.state.achievements[name]);
      original.call(this, name);
      if (!fresh || !window.RO || !window.RO.ACHIEVEMENTS) { return; }
      var a = window.RO.ACHIEVEMENTS.filter(function(x) { return x.id === name; })[0];
      if (!a) { return; }
      toastQueue.push(a.title);
      if (!toastTimer) { toastTimer = setTimeout(showAchievementToast, 200); }
    };
    proto.achieve.roWrapped = true;
  }
  $(wrapAchieve);

  // ---------- music: period recordings, shuffled, from the start of a game ----------
  // The engine's audio() plays the first file and then picks at random from the playlist when a track ends. It is started
  // once, after the player's first click into a game (browsers only play sound after a click).
  var TRACKS = [
    ['music/marseillaise.ogg', "The Workers' Marseillaise (1917)"],
    ['music/varshavianka.ogg', 'Varshavianka (the Volga choir, 1928)'],
    ['music/rachmaninoff.ogg', 'Rachmaninoff plays his Prelude in C-sharp minor (1920)'],
    ['music/internationale.ogg', 'The Internationale (orchestral)']
  ];
  var musicStarted = false;
  function startMusic() {
    var ui = window.dendryUI;
    if (musicStarted || !ui || ui.disable_audio || !ui.audio) { return; }
    musicStarted = true;
    var order = TRACKS.map(function(t) { return t[0]; });
    var first = Math.floor(Math.random() * order.length);
    order.unshift(order.splice(first, 1)[0]);
    try { ui.audio(order.join(' ') + ' shuffle'); } catch (e) { musicStarted = false; }
  }
  function trackName() {
    var a = window.dendryUI && window.dendryUI.currentAudio, src = a ? decodeURIComponent(a.src || '') : '';
    for (var i = 0; i < TRACKS.length; i++) { if (src.indexOf(TRACKS[i][0]) >= 0) { return TRACKS[i][1]; } }
    return '';
  }
  $(function() {
    // the Options page shows what is playing; turning music on starts it if it never started
    var show = window.showOptions;
    window.showOptions = function() { show(); $('#currently_playing').text(trackName() || (window.dendryUI.disable_audio ? 'music is off' : 'nothing yet')); };
    var on = window.enableAudio;
    window.enableAudio = function() { on(); var Q = qualities(); if (Q && Q.started === 1) { startMusic(); } };
  });

  // ---------- party-select screen ----------
  function decorateParties() {
    var id = sceneId();
    if (id !== 'root.start') { return; }
    setTimeout(function() {
      $('#content ul.choices li').each(function() {
        var li = $(this), txt = li.text();
        var img = null;
        if (txt.indexOf('Mensheviks') === 0 || txt.indexOf('The Mensheviks') === 0) { img = 'men'; }
        else if (txt.indexOf('Socialist Revolutionaries') >= 0) { img = 'sr'; }
        else if (txt.indexOf('Left SRs') >= 0) { img = 'lsr'; }
        if (img && !li.hasClass('party-choice')) {
          li.addClass('party-choice').prepend('<img class="party-emblem" src="img/parties/' + img + '.svg?v=2" alt="">');
        }
      });
    }, 30);
  }

  window.onDisplayContent = function() {
    wrapAchieve();
    window.updateSidebar();
    showEffects();
    decorateParties();
    renderParliaments();
    renderRecap();
    renderAchievements();
    cardSubtitles();
    var Q0 = qualities();
    if (Q0 && Q0.started === 1) { startMusic(); }
    if (phone()) { window.closeDrawers(); }
  };

  // the first page is displayed before this script runs: draw (or hide) the sidebar once the page is ready
  $(function() { setTimeout(function() { window.updateSidebar(); }, 150); });

  // no native tooltips on the cards (the card shows its own subtitle inside itself)
  $(function() {
    var strip = function() { $('#content a.card[title]').removeAttr('title'); cardSubtitles(); };
    var target = document.getElementById('content');
    if (target && window.MutationObserver) { new MutationObserver(strip).observe(target, {childList: true, subtree: true}); }
    strip();
  });

  // redraw the sidebar when the hand changes (cards played in the same scene)
  window.refreshSidebar = function() { window.updateSidebar(); };
}());
