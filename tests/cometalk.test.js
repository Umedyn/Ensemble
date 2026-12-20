// Someone the scene has talking with the player comes to the player's room
// (the owner's playtests: a friend chatting at your desk while her card and
// the map had her in her own classroom), unless the talk is from afar (a
// phone, a message, magic), they are seen leaving, or they can't get there.
const test = require('node:test');
const assert = require('node:assert/strict');
const { newGame, mockLLM } = require('./helpers');

// Seiryo on a school morning: Sora in Class 1-B, Aoi in her own class next door.
function school() {
  const g = newGame('seiryo-high', 'hayakawa');
  const { E, state } = g;
  state.time = { day: 99, hour: 10 };
  Object.values(state.characters).forEach((c) => { c.agenda = null; });
  E.Engine.setLocation(state, 'sora', 'classroom-1b');
  E.Engine.setLocation(state, 'aoi', 'classroom-1c');
  return Object.assign(g, { Eng: E.Engine, res: { guards: [] } });
}
const talk = (g, text, passed) => g.Eng.cameToTalk(g.state, [{ at: 0, text: 'You open your notebook.' }, { at: 20, text }], 60, g.res, passed);
const where = (g, id) => g.state.characters[id].status.location;
const said = (g, type) => g.res.guards.filter((x) => x.type === type).map((x) => x.detail);

test('someone the scene has talking with the player comes over to the player\'s room, at the beat they talk', () => {
  const g = school();
  const moved = talk(g, 'Aoi leans over your desk, whispering, "Did you see the new teacher?"');
  assert.equal(where(g, 'aoi'), 'classroom-1b');
  assert.deepEqual(JSON.parse(JSON.stringify(moved.map((m) => [m.id, m.from, m.to, m.at]))), [['aoi', 'classroom-1c', 'classroom-1b', 20]]);
  assert.match(said(g, 'came over')[0], /Aoi Shiraishi|Aoi .*comes over from Class 1-C/);
  // "says Aoi" counts too.
  const h = school();
  talk(h, '"You look tired," says Aoi.');
  assert.equal(where(h, 'aoi'), 'classroom-1b');
});

test('a phone, a message or magic keeps them where they are, and so does being named only in someone else\'s line', () => {
  for (const text of [
    'Your phone buzzes. Aoi says, "Where are you? The bell went."',
    'A message from Aoi lights up the screen: "Lunch?" she asks.',
    'Mio asks, "Has anyone seen Aoi today?"',
    'Aoi says nothing. Mio frowns at you. "Well?"',
  ]) {
    const g = school();
    talk(g, text);
    assert.equal(where(g, 'aoi'), 'classroom-1c', text);
    assert.deepEqual(said(g, 'came over'), [], text);
  }
});

test('nor does it bring someone who is seen leaving, someone too far to come, or someone behind a locked door', () => {
  const leaving = school();
  talk(leaving, 'Aoi grins and says, "See you at lunch!" She heads out the door.');
  assert.equal(where(leaving, 'aoi'), 'classroom-1c');
  const far = school();
  far.Eng.setLocation(far.state, 'aoi', 'tokyo-campus');
  talk(far, 'Aoi laughs and says, "You never change."');
  assert.equal(where(far, 'aoi'), 'tokyo-campus');
  assert.match(said(far, 'talks from afar')[0], /too far/);
  const roof = school();
  roof.Eng.setLocation(roof.state, 'aoi', 'rooftop');
  talk(roof, 'Aoi says, "Up here!"');
  assert.equal(where(roof, 'aoi'), 'rooftop');
  assert.ok(said(roof, 'talks from afar').length);
});

test('someone in a room the player went through talked with them there, and stays', () => {
  const g = school();
  g.Eng.setLocation(g.state, 'aoi', 'hallway');
  talk(g, 'In the corridor Aoi asks, "Ready for the test?"', ['hallway']);
  assert.equal(where(g, 'aoi'), 'hallway');
});

test('in a played turn the map shows them coming over at their beat, and a step-in before it leaves them where they were', async () => {
  const g = school();
  const { E, state } = g;
  mockLLM(E, (call) => {
    if (call.kind.startsWith('intent (agenda)')) return { routine: true };
    if (call.kind.startsWith('intent')) return { player: { summary: 'reads' }, intents: [], events: [] };
    if (call.kind.startsWith('narrate')) return '[+0m] You read the first chapter while the room fills.\n\n[+20m] Aoi drops into the seat beside you and asks, "Did you do the reading?"';
    if (call.kind.startsWith('update')) return { facts: [], state: [], relations: [] };
    return { title: 'T', summary: 'S' };
  });
  const out = await E.Engine.runTurn(state, 'I read my textbook.', 'hour');
  assert.ok([...out.res.guards].some((x) => x.type === 'came over'));
  assert.equal(where(g, 'aoi'), 'classroom-1b');
  const moves = [...E.Engine.sceneMoves(state)].filter((m) => m.id === 'aoi');
  assert.deepEqual(JSON.parse(JSON.stringify(moves.map((m) => [m.from, m.to, m.beat]))), [['classroom-1c', 'classroom-1b', 1]]);
  assert.equal(E.Engine.sceneAt(state, 0).people.aoi, 'classroom-1c', 'not yet at the first beat');
  // Stepping in after the first beat: she never came.
  await E.Engine.commitPending(state, 1, () => {});
  assert.equal(where(g, 'aoi'), 'classroom-1c');
});

test('someone the scene has talking with the player in their room stays with them the next turn', async () => {
  const g = school();
  const { E, state } = g;
  E.Engine.setLocation(state, 'aoi', 'classroom-1b');
  state.characters.aoi.routineState = { slot: null, left: 'classroom-1b' };
  let n = 0;
  mockLLM(E, (call) => {
    if (call.kind.startsWith('intent (agenda)')) return { routine: true };
    if (call.kind.startsWith('intent')) return { player: { summary: 'listens' }, intents: [], events: [] };
    if (call.kind.startsWith('narrate')) return n++ === 0 ? '[+0m] Aoi perches on your desk and says, "So, about the festival."' : '[+0m] You listen.';
    if (call.kind.startsWith('update')) return { facts: [], state: [], relations: [] };
    return { title: 'T', summary: 'S' };
  });
  await E.Engine.runTurn(state, 'I listen to Aoi.', 'moment');
  assert.equal(where(g, 'aoi'), 'classroom-1b', 'the player is dealing with her');
  // The next action doesn't name her, but the scene had her talking with the player.
  await E.Engine.runTurn(state, 'I nod along.', 'moment');
  assert.equal(where(g, 'aoi'), 'classroom-1b', 'still talking: she stays');
  // A turn later, with no talk and no name, she goes back to her own class.
  await E.Engine.runTurn(state, 'I look out of the window.', 'moment');
  assert.equal(where(g, 'aoi'), 'classroom-1c');
});
