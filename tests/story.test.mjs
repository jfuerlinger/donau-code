import { Story, schema } from "../packages/gameplay/quests.ts";
import test from "node:test";
import assert from "node:assert/strict";
import data from "../cities/linz/de.json" with { type: "json" };
test("Schema verwirft ungültige Antworten", () =>
  assert.throws(() =>
    schema.parse([{ ...data[0], steps: [{ ...data[0].steps[0], answer: 8 }] }]),
  ));
for (const choice of [0, 1])
  test("Durchlauf mit Entscheidung " + choice, () => {
    const game = new Story(data);
    for (let n = 0; game.step && n < 40; n++) {
      const step = game.step;
      assert.equal(game.interact(...game.target, 1, 0), "ok");
      if (step.circuit) {
        assert.ok(!game.answer(3));
        game.answer(0);
        game.answer(2);
      }
      if (step.recall) assert.ok(!game.answer(1 - choice));
      assert.ok(game.answer(step.circuit ? 3 : (step.answer ?? choice)));
    }
    assert.equal(game.state.done.length, 11);
    assert.equal(
      game.state.cash,
      data.reduce((a, b) => a + b.reward, 0),
    );
  });
test("Zeit, Schaden, Parken und gesperrte Aufträge", () => {
  const g = new Story(data);
  g.select(4);
  assert.equal(g.state.id, 0);
  assert.ok(g.tick(241, false));
  g.state.id = 4;
  g.state.stage = 1;
  assert.equal(g.interact(...g.target, 0, 0), "vehicle");
  for (let i = 0; i < 3; i++) g.tick(0.1, true);
  assert.equal(g.state.stage, 0);
  g.select(9);
  assert.equal(g.interact(...g.target, 1, 4), "park");
});
