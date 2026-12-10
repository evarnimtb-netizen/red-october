#!/usr/bin/env node
// Unit tests for source/model.js: node tools/test/test_model.js (exits with status 1 on a failure).
// They pin down the rules that the scenes and the interface rely on; run them after changing the model.
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var RO = require('../../source/model.js');

var passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; } catch (e) { failed++; console.log('FAIL ' + name + '\n  ' + (e && e.message)); }
}
// a plain mid-1917 state, in the government, with a few angry camps
function state(extra) {
  var Q = {dix: 10, year: 1917, month: 7, in_coalition: 1, gov_kadets: 1, homogeneous_gov: 0, at_war: 1,
           pol_land: 0, pol_food: 1, pol_war: 0, pol_order: 0, pol_labour: 0, land_committees: 0,
           rel_kad: 40, rel_bol: 30, rel_ally: 60, army_discipline: 45, right_threat: 30, bolshevik: 20,
           soviet_democracy: 70, repression: 5, resources: 3, members: 100, militia: 0, ally_lvl: 2,
           ant_kad: 0, ant_gen: 0, ant_bol: 0, player_poll: 30, player_slot: 'sr', partner_name: 'Mensheviks'};
  for (var k in extra) { Q[k] = extra[k]; }
  return Q;
}

test('the served model is a copy of source/model.js (run tools/build/sync_model.sh)', function() {
  var a = fs.readFileSync(path.join(__dirname, '..', '..', 'source', 'model.js'), 'utf8');
  var b = fs.readFileSync(path.join(__dirname, '..', '..', 'out', 'html', 'model.js'), 'utf8');
  assert.strictEqual(a, b);
});

test('seats add up to the size of the body', function() {
  var Q = state({res_bol: 24.3, res_sr: 38.1, res_men: 3.2, res_kad: 4.7, res_pop: 1.1, res_nat: 13.4, res_oth: 15.2, res_lsr: 0, seats_total: 703, lsr_split: 1});
  RO.recordParliament(Q, 'assembly', 'The Constituent Assembly');
  var total = Q.parl_assembly.rows.reduce(function(a, r) { return a + r[2]; }, 0);
  assert.strictEqual(total, 703);
});

test('seats never exceed the size of the body, even when the shares add up to more than 100', function() {
  var Q = state({res_bol: 30.9, res_sr: 40.9, res_men: 10.9, res_kad: 10.9, res_pop: 0, res_nat: 5.9, res_oth: 5.9, res_lsr: 0, seats_total: 703, lsr_split: 1});
  RO.recordParliament(Q, 'assembly', 'The Constituent Assembly');
  var total = Q.parl_assembly.rows.reduce(function(a, r) { return a + r[2]; }, 0);
  assert.strictEqual(total, 703);
});

test('the Left SRs are not drawn as a party of their own before the split', function() {
  var Q = state({res_lsr: 0.4, res_sr: 50, res_bol: 49.6, res_lsr_in: 8, seats_total: 100, lsr_split: 0});
  RO.recordParliament(Q, 'congress', 'Congress');
  assert.ok(!Q.parl_congress.rows.some(function(r) { return r[0] === 'lsr'; }));
  assert.strictEqual(Q.parl_congress.lsrIn, 8);
});

test('a Cabinet policy counts against the party only while it is in the government', function() {
  var inGov = RO.offence(state({pol_land: 2}));
  assert.ok(inGov.kad.why.some(function(w) { return w.area === 'land'; }));
  var out = RO.offence(state({pol_land: 2, in_coalition: 0}));
  assert.ok(!out.kad.why.some(function(w) { return w.area === 'land'; }));
  assert.strictEqual(RO.rollback(state({pol_land: 2, in_coalition: 0}), 'kad'), '');
});

test('a phased-in policy angers less', function() {
  var hard = RO.offence(state({pol_land: 2})).kad.score;
  var soft = RO.offence(state({pol_land: 2, soft_land: 1})).kad.score;
  assert.ok(soft < hard);
});

test('no camp reacts under the Bolshevik regime, and pending reactions are dropped', function() {
  var Q = state({bol_regime: 1, opp_kad_ev: 1, opp_gen_ev: 2, opp_bol_ev: 1, ant_kad: 90, ant_gen: 90});
  RO.oppositionTurn(Q, 1);
  assert.strictEqual(Q.opp_kad_ev + Q.opp_gen_ev + Q.opp_bol_ev, 0);
  assert.strictEqual(RO.opposition(Q).length, 0);
});

test('hostility moves towards what the camp objects to', function() {
  var Q = state({pol_land: 2, pol_labour: 2, gov_kadets: 0, homogeneous_gov: 1});
  for (var i = 0; i < 6; i++) { Q.opp_kad_timer = 1; RO.oppositionTurn(Q, 1); }
  assert.ok(Q.ant_kad > 50, 'ant_kad ' + Q.ant_kad);
});

test('the exile warning: shown when the Mensheviks would be driven abroad, or are one step from it', function() {
  var base = {player_party: 'menshevik', bol_regime: 1, difficulty: 0, mem_scale: 1, members: 100, repression: 20, dix: 60};
  assert.strictEqual(RO.exileRisk(state(Object.assign({}, base, {legality: 3}))), null);
  assert.strictEqual(RO.exileRisk(state(Object.assign({}, base, {legality: 1}))).level, 2);
  assert.strictEqual(RO.exileRisk(state(Object.assign({}, base, {legality: 1, difficulty: -1}))), null, 'on Easy only a ban means exile');
  assert.strictEqual(RO.exileRisk(state(Object.assign({}, base, {legality: 3, members: 15}))).level, 2);
  // one step above the line in 1920, with the 1921 arrests still to come and no programme
  assert.strictEqual(RO.exileRisk(state(Object.assign({}, base, {legality: 2, dix: 84}))).level, 1);
  assert.strictEqual(RO.exileRisk(state(Object.assign({}, base, {legality: 2, dix: 84, program_adopted: 1}))), null);
  assert.strictEqual(RO.exileRisk(state(Object.assign({}, base, {legality: 1, player_party: 'sr'}))), null, 'only the Mensheviks have the exile ending');
  assert.strictEqual(RO.exileRisk(state(Object.assign({}, base, {legality: 1, bol_regime: 0}))), null);
});

test('a standing grievance fades: hostility drops slowly, and a new offence rekindles it', function() {
  var Q = state({pol_land: 2, pol_labour: 2, gov_kadets: 0, homogeneous_gov: 1});
  var month = function() { Q.opp_kad_timer = 1; RO.oppositionTurn(Q, 1); };
  for (var i = 0; i < 6; i++) { month(); }
  var peak = Q.ant_kad;
  for (i = 0; i < 18; i++) { month(); }
  assert.ok(Q.ant_kad < peak - 10, 'peak ' + peak + ' now ' + Q.ant_kad);
  var before = Q.ant_kad;
  month();
  assert.ok(before - Q.ant_kad < 5, 'it falls slowly: ' + before + ' -> ' + Q.ant_kad);
  Q.pol_war = 1; month(); month();
  assert.ok(Q.ant_kad > before, 'a new offence rekindles it');
});

test('the Break answer in an event always tries, and a failure does not re-queue the event', function() {
  for (var i = 0; i < 200; i++) {
    var Q = state({ant_kad: 100, opp_kad_timer: 4, resources: 0});
    RO.breakCamp(Q, 'kad');
    assert.ok(!/too strong/.test(Q.sq_text));
    if (!Q.sq_won) {
      assert.strictEqual(Q.opp_kad_ev || 0, 0);
      assert.strictEqual(Q.opp_kad_timer, 4);
    }
    assert.ok(Q.resources >= 0);
  }
});

test("a law's force option leaves alone a camp under 45%", function() {
  var Q = state({ant_kad: 100, militia: 0, ally_lvl: 0, resources: 0, army_discipline: 20, soviet_democracy: 30, in_coalition: 0});
  assert.ok(RO.squashOdds(Q, 'kad') < 0.45);
  RO.squashAll(Q, ['kad']);
  assert.ok(/too strong to touch/.test(Q.sq_text));
  assert.strictEqual(Q.break_log, undefined);
});

test('a law phased in does 60% of its effects and costs a resource', function() {
  var Q = state({land_pressure: 50});
  RO.law(Q, 'slow', function() { RO.add(Q, {land_pressure: -10, rel_kad: -6}); }, 'Test law');
  assert.strictEqual(Q.land_pressure, 44);
  assert.strictEqual(Q.resources, 2);
  assert.ok(Q.ant_kad > 0 && Q.ant_kad < 7.2, 'ant_kad ' + Q.ant_kad);
  assert.deepStrictEqual(Q.laws_log[0].slice(1, 3), ['Test law', 'slow']);
});

test('a law that says how much it angers is believed', function() {
  var Q = state({});
  RO.law(Q, 'decree', function() { RO.add(Q, {rel_kad: -8, ant_kad: 14, ant_gen: 8, ant_bol: -3}); });
  assert.strictEqual(Q.ant_kad, 14);
  assert.strictEqual(Q.ant_gen, 8);
  assert.strictEqual(Q.ant_bol, 0);
});

test('lawHits and the generator rule agree on the threshold', function() {
  var h = RO.lawHits({rel_kad: -2, right_threat: 1, rel_bol: -1});
  assert.ok(h.kad >= 2 && h.gen >= 2 && h.bol < 2);
  var py = fs.readFileSync(path.join(__dirname, '..', 'build', 'lawvariants.py'), 'utf8');
  assert.ok(/LAW_HIT_MIN = 2/.test(py) && /\* 1\.2/.test(py) && /\* 2/.test(py));
});

test('the run is recorded once a turn', function() {
  var Q = state({});
  RO.recordTurn(Q); RO.recordTurn(Q);
  Q.dix = 11; RO.recordTurn(Q);
  assert.strictEqual(Q.hist.length, 2);
  assert.strictEqual(Q.hist[1][0], 11);
});

test('display() publishes the strength and the odds the scenes read', function() {
  var Q = state({});
  RO.updateFactions && RO.clampStats(Q);
  RO.display(Q);
  assert.ok(typeof Q.strength === 'number' && isFinite(Q.strength));
  ['kad', 'gen', 'bol'].forEach(function(k) { assert.ok(Q['odds_' + k] >= 10 && Q['odds_' + k] <= 90); });
});

test('against the Bolsheviks an alliance with them does not count toward the party\'s strength', function() {
  var Q = state({ally_bol: 2});
  RO.clampStats(Q);
  RO.display(Q);
  assert.strictEqual(Q.strength - Q.strength_bol, 8);
});

test('complaints that creep up by small steps still start the opposition\'s clock again', function() {
  var Q = state({pol_land: 2, opp_kad_age: 0});
  RO.oppositionTurn(Q, 1);
  for (var i = 0; i < 6; i++) {
    Q.opp_kad_base -= 0.2;  // as if the complaints had grown by 0.2 a month since the clock started
    RO.oppositionTurn(Q, 1);
  }
  assert.ok(Q.opp_kad_age < 6, 'age ' + Q.opp_kad_age);
});

test('swapping advisors keeps the council at four, with the one chosen in and the one chosen out', function() {
  var Q = state({player_party: 'menshevik', adv_active: ['dan', 'chkheidze', 'potresov', 'lidia']});
  ['dan', 'chkheidze', 'potresov', 'lidia', 'abramovich', 'liber', 'sukhanov', 'khinchuk'].forEach(function(id) { Q[id + '_advisor'] = 1; });
  RO.swapAdvisor(Q, 'abramovich', 'dan');
  assert.strictEqual(Q.adv_active.length, 4);
  assert.ok(Q.adv_active.indexOf('abramovich') >= 0 && Q.adv_active.indexOf('dan') < 0, Q.adv_active.join(','));
});

test('a weak camp only grumbles: furious but powerless Bolsheviks never act', function() {
  for (var i = 0; i < 300; i++) {
    var Q = state({dix: 12, bolshevik: 12, ant_bol: 95, order: 1, pol_order: 1});
    RO.oppositionTurn(Q, 1);
    assert.strictEqual(Q.opp_bol_ev || 0, 0);
  }
});

test('a camp needs strength 40 to take up arms', function() {
  for (var i = 0; i < 300; i++) {
    var Q = state({right_threat: 30, ant_gen: 99, opp_gen_n: 2});
    RO.oppositionTurn(Q, 1);
    assert.ok((Q.opp_gen_ev || 0) < 2);
  }
});

test('without the war the ruble recovers under a republic, and falls under War Communism', function() {
  var Q = state({at_war: 0, ruble: 10, bread: 40, war_weariness: 40, land_pressure: 40, bol_regime: 0});
  for (var i = 0; i < 12; i++) { RO.drift(Q, 1); }
  assert.ok(Q.ruble > 25, 'republic ruble ' + Q.ruble);
  var B = state({at_war: 0, ruble: 30, bread: 40, war_weariness: 40, land_pressure: 40, bol_regime: 1, dix: 50, repression: 10, legality: 2, red_army: 20});
  for (i = 0; i < 6; i++) { RO.drift(B, 1); }
  assert.ok(B.ruble < 30, 'War Communism ruble ' + B.ruble);
  // ... but ever more slowly: it settles above the floor instead of sitting at 0 for a year
  for (i = 0; i < 30; i++) { RO.drift(B, 1); }
  assert.ok(B.ruble > 5 && B.ruble < 10, 'War Communism ruble after three years ' + B.ruble);
  assert.ok(B.bread > 5, 'War Communism bread after three years ' + B.bread);
});

test('a republic at peace lets the war weariness fall', function() {
  var Q = state({at_war: 0, ruble: 40, bread: 40, war_weariness: 60, land_pressure: 40, bol_regime: 0});
  for (var i = 0; i < 12; i++) { RO.drift(Q, 1); }
  assert.ok(Q.war_weariness < 60, 'weariness ' + Q.war_weariness);
});

test('difficulty still matters after 1918: the economy and goodwill', function() {
  function run(d) {
    var Q = state({at_war: 1, difficulty: d, ruble: 50, bread: 50, war_weariness: 40, land_pressure: 40, bol_regime: 0, rel_bol: 60, rel_base_bol: 25});
    for (var i = 0; i < 6; i++) { RO.drift(Q, 1); }
    return Q;
  }
  var e = run(-1), n = run(0), h = run(1);
  assert.ok(e.ruble > n.ruble && n.ruble > h.ruble, 'ruble ' + [e.ruble, n.ruble, h.ruble]);
  assert.ok(e.bread > n.bread && n.bread > h.bread, 'bread ' + [e.bread, n.bread, h.bread]);
  assert.ok(e.rel_bol > n.rel_bol && n.rel_bol > h.rel_bol, 'relations ' + [e.rel_bol, n.rel_bol, h.rel_bol]);
});

test('advisors leave the council when they leave Russia, are jailed or die', function() {
  var Q = state({player_party: 'sr', chernov_advisor: 1, gots_advisor: 1, avksentiev_advisor: 1, zenzinov_advisor: 1, volsky_advisor: 1, dix: 60});
  var a = RO.advisorsAvailable(Q);
  assert.ok(a.indexOf('chernov') >= 0 && a.indexOf('gots') >= 0);
  Q.dix = 95;
  a = RO.advisorsAvailable(Q);
  assert.ok(a.indexOf('chernov') < 0 && a.indexOf('gots') < 0, a.join(','));
  assert.ok(a.indexOf('volsky') >= 0);
});

test('an alliance that cannot go further says why', function() {
  var Q = state({player_party: 'menshevik', rel_bol: 83, ally_bol: 2, vikzhel_deal: 0, assembly_survives: 0, lsr_in_gov: 0, bol_regime: 1});
  RO.formalize(Q, 'bol');
  assert.strictEqual(Q.alliance_msg, 0);
  assert.ok(['power', 'lines'].indexOf(Q.alliance_why) >= 0, Q.alliance_why);
});

test('goodwill fades more slowly than quarrels heal', function() {
  var Q = state({at_war: 0, rel_ally: 80, rel_base_ally: 55, rel_bol: 10, rel_base_bol: 25});
  for (var i = 0; i < 6; i++) { RO.drift(Q, 1); }
  assert.ok(Q.rel_ally > 72 && Q.rel_ally < 80, 'untended goodwill ' + Q.rel_ally);
  assert.ok(Q.rel_bol > 15 && Q.rel_bol < 25, 'a quarrel heals ' + Q.rel_bol);
});

test('achievements at the end: endings, wins, and the ones counted across games', function() {
  var ids = RO.ACHIEVEMENTS.map(function(a) { return a.id; });
  assert.strictEqual(new Set(ids).size, ids.length, 'ids are unique');
  var Q = state({player_party: 'sr', ending: 'constituent_republic', difficulty: 1, laws_log: [[30, 'Land', 'decree', 'kad']]});
  var got = RO.achievementsAtEnd(Q, {});
  ['game_completed', 'ending_constituent_republic', 'constituent_republic_win', 'won_sr', 'clean_hands', 'against_the_current'].forEach(function(id) {
    assert.ok(got.indexOf(id) >= 0, id + ' in ' + got.join(','));
  });
  got.forEach(function(id) { assert.ok(ids.indexOf(id) >= 0, 'listed: ' + id); });
  Q.laws_log.push([40, 'Order', 'force', 'bol']);
  assert.ok(RO.achievementsAtEnd(Q, {}).indexOf('clean_hands') < 0, 'force spoils clean hands');
  assert.ok(RO.achievementsAtEnd(Q, {won_menshevik: 1, won_lsr: 1}).indexOf('three_roads') >= 0);
  var every = {};
  RO.ACHIEVEMENTS.forEach(function(a) { if (a.ending && a.ending !== 'white') { every[a.id] = 1; } });
  var L = state({player_party: 'menshevik', ending: 'white'});
  assert.ok(RO.achievementsAtEnd(L, every).indexOf('every_road') >= 0);
  assert.ok(RO.achievementsAtEnd(L, {}).indexOf('won_menshevik') < 0, 'a loss is not a win');
  // every ending the game can reach has its achievement
  var src = require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'source', 'scenes', 'game_over.scene.dry'), 'utf8');
  (src.match(/eg_(\w+) if ending = '(\w+)'/g) || []).forEach(function(m) {
    var e = m.match(/'(\w+)'/)[1];
    assert.ok(ids.indexOf('ending_' + e) >= 0, 'ending achievement for ' + e);
  });
});

test('the Left SRs stay inside the SR party until the split, and a lent advisor goes home when a coalition ends', function() {
  var Q = state({player_party: 'lsr', rel_ally: 45, ally_lvl: 3, lsr_split: 0});
  RO.alliancesTurn(Q, 1);
  assert.strictEqual(Q.ally_lvl, 3, 'inside the party');
  assert.ok(!Q.coalition_reached, 'the starting bond is not an achievement');
  assert.strictEqual(Q.blocs, 0, 'a faction inside a party is not a bloc');
  Q.lsr_split = 1; RO.alliancesTurn(Q, 1);
  assert.strictEqual(Q.ally_lvl, 0, 'the split ends it');
  var M = state({player_party: 'menshevik', rel_ally: 80, ally_lvl: 3});
  RO.alliancesTurn(M, 1);
  assert.strictEqual(M.chernov_advisor, 1, 'Chernov lent at the coalition');
  M.rel_ally = 40; RO.alliancesTurn(M, 1);
  assert.ok(M.ally_lvl < 3 && !M.chernov_advisor && !M.lent_chernov, 'Chernov returned');
});

console.log(passed + ' passed, ' + failed + ' failed');
if (failed) { process.exit(1); }
