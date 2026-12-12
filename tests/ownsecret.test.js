// The player character's own secret: the player knows it, so the intent and
// the narrator see it and scenes can play close to it (rule 6). Nobody else's
// secret reaches the narrator, and the header never carries it.
const test = require('node:test');
const assert = require('node:assert/strict');
const { newGame } = require('./helpers');

function prompts(state, E) {
  const P = E.Prompts;
  const present = E.Engine.present(state);
  const here = state.characters[state.player].status.location;
  const res = { outcomes: [{ id: state.player, action: 'Checks the logs.', visible: true }], events: [] };
  const frame = { startLoc: here, startTime: E.fmtTime(state), stepId: 'hour', stepLabel: 'about an hour', spanMinutes: 60 };
  const skipFrame = { startLoc: here, startTime: frame.startTime, endTime: 'later', days: 3 };
  const skipRes = { outcomes: [], events: [], major: { text: '[major] An alarm sounds.' } };
  return {
    header: P.header(state),
    intent: P.intent(state, present, 'Check the logs.', 'about an hour', 'hour', {}),
    intentPlayer: P.intentPart(state, present, 'Check the logs.', 'about an hour', 'hour', {}, present, { part: 'player' }),
    intentEvents: P.intentPart(state, present, 'Check the logs.', 'about an hour', 'hour', {}, present, { part: 'events', player: { summary: 'check the logs' }, intents: [] }),
    narrate: P.narrate(state, present, 'Check the logs.', frame, res),
    narrateMore: P.narrateMore(state, present, 'Check the logs.', frame, res, '[+0m] You look.', 10),
    skipIntent: P.skipIntent(state, 'Keep busy.', { reason: 'horizon' }, skipFrame, skipRes, []),
    narrateSkip: P.narrateSkip(state, 'Keep busy.', skipFrame, [], [], skipRes, present),
    suggest: P.suggest(state),
  };
}

test("the narrator and the intent know the player's own secret, so scenes can play close to it", () => {
  const { E, state } = newGame('mars-station', 'garage');
  const pc = state.characters[state.player];
  assert.ok(pc.secret, 'the garage start\'s player has a secret');
  const out = prompts(state, E);
  ['intent', 'intentPlayer', 'intentEvents', 'narrate', 'narrateMore', 'skipIntent', 'narrateSkip'].forEach((k) => {
    assert.ok(out[k].includes(pc.secret), `${k} carries the player's secret`);
    if (k !== 'intent') assert.match(out[k], /OWN SECRET \(the player knows it; no one else does\)/);
  });
  assert.ok(!out.header.includes(pc.secret), 'never in the header');
  assert.ok(!out.suggest.includes(pc.secret), 'not in suggested actions');
});

test("the narrator still sees nobody else's secret", () => {
  const { E, state } = newGame('mars-station', 'garage');
  const out = prompts(state, E);
  Object.values(state.characters).filter((c) => c.id !== state.player && c.secret).forEach((c) => {
    assert.ok(!out.narrate.includes(c.secret), `${c.name}'s secret stays out of the narration`);
    assert.ok(!out.narrateSkip.includes(c.secret));
  });
});

test('a player without a secret gets no block', () => {
  const { E, state } = newGame('mars-station', 'garage');
  delete state.characters[state.player].secret;
  const out = prompts(state, E);
  assert.ok(!/OWN SECRET|own secret/.test(out.narrate + out.intent));
});
