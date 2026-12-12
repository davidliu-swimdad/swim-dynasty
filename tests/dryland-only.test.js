'use strict';
const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');

for (const language of ['en', 'zh']) {
 test(language + ' empty pool plans do not erase intentional dryland plans', () => {
  const html = fs.readFileSync('training.' + language + '.html', 'utf8');
  const line = html.split('\n').find(line => line.includes('game.training=autoTraining(game);game.plans=groupPlans()'));
  assert.ok(line);
  for (const [load, dryland, expectedAuto] of [
   [{}, undefined, true],
   [{}, {mobility: 0}, true],
   [{}, {mobility: 37}, false],
   [{speed: 40}, {}, false]
  ]) {
   const plan = {groups: [{load, dryland}], assignment: {swimmer: 0}};
   const game = {training: plan, plans: []};
   let calls = 0;
   const sum = record => Object.values(record).reduce((a,b) => a+b, 0);
   vm.runInNewContext(line, {
    game, training: () => game.training,
    groupTotal: g => sum(g.load), dryTotal: sum,
    autoTraining: () => { calls++; return {groups: []}; },
    groupPlans: () => []
   });
   assert.equal(calls, Number(expectedAuto));
   if (!expectedAuto) assert.equal(game.training, plan);
  }
 });
}
