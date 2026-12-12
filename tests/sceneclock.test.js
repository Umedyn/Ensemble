// The clock at the beat markers (playtest 2026-12-11, Gemma 4 12B on Seiryo
// High: "as the afternoon lessons wind down" at 12:56, two hours into a scene
// that began at 10:56). Small models don't add minutes to a time, so the
// narration prompts give each marker's time and part of the day.
const test = require('node:test');
const assert = require('node:assert/strict');
const { newGame } = require('./helpers');

function scene(stepId, span) {
  const { E, state } = newGame('seiryo-high', 'hayakawa');
  const P = E.Prompts;
  const present = E.Engine.present(state);
  const here = state.characters[state.player].status.location;
  // The narrator writes once time has moved: the scene ends at the state's time.
  state.time.hour = 13 + 56 / 60;
  const frame = { startLoc: here, startTime: 'then', stepId, stepLabel: 'a few hours', spanMinutes: span };
  const res = { outcomes: [{ id: state.player, action: 'Goes to class.', visible: true }], events: [] };
  return { E, state, P, present, frame, res };
}

test('a scene of a few hours tells the narrator the clock at its markers, with the part of the day', () => {
  const { P, state, present, frame, res } = scene('hours', 180);
  const text = P.narrate(state, present, 'Get through the morning classes.', frame, res);
  assert.match(text, /Clock: \[\+0m\] 10:56 \(morning\), \[\+60m\] 11:56 \(midday\), \[\+120m\] 12:56 \(midday\), \[\+180m\] 13:56 \(afternoon\)\./);
  assert.match(text, /fits its time of day/);
  // The continuation too, in minutes.
  assert.match(P.narrateMore(state, present, 'Get through the morning classes.', frame, res, '[+0m] You sit.', 30), /Clock: \[\+0m\] 10:56/);
});

test('a long span is in hours and names the day once it passes midnight; a one-beat scene or a span of days has no clock', () => {
  const { P, state } = scene('morning', 20 * 60);
  const line = P.clockLine(state, 20 * 60, 'h');
  assert.match(line, /^Clock: \[\+0h\] 17:56 \(early evening\), \[\+6h\] 23:56 \(night\), \[\+12h\] \w+ \d+ \w+ \d+, 05:56 \(early morning\)/);
  const one = scene('moment', 10);
  assert.doesNotMatch(one.P.narrate(one.state, one.present, 'Wave.', one.frame, one.res), /Clock:/);
  assert.equal(P.clockLine(state, 4 * 1440), null);
});
