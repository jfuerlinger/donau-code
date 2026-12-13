import { z } from "zod";
const point = z.tuple([z.number(), z.number()]);
const step = z
  .object({
    at: point,
    end: point.optional(),
    goal: z.string().min(1),
    line: z.string().min(1),
    radius: z.number().positive().default(16),
    choices: z.array(z.string()).min(2).max(4).optional(),
    answer: z.number().int().nonnegative().optional(),
    circuit: z.array(z.string()).length(3).optional(),
    mask: z.number().int().min(0).max(7).optional(),
    fragile: z.boolean().optional(),
    vehicle: z.boolean().optional(),
    park: z.boolean().optional(),
    remember: z.boolean().optional(),
    recall: z.boolean().optional(),
    search: z.boolean().optional(),
  })
  .strict()
  .refine(
    (s) =>
      (s.answer === undefined || s.answer < (s.choices?.length ?? 0)) &&
      !!s.circuit === (s.mask !== undefined) &&
      (!(s.remember || s.recall) || !!s.choices),
  );
export const schema = z
  .array(
    z
      .object({
        title: z.string().min(1),
        steps: z.array(step).min(1),
        reward: z.number().positive(),
        side: z.boolean().default(false),
        limit: z.number().positive().optional(),
      })
      .strict(),
  )
  .min(1);
export class Story {
  list: z.infer<typeof schema>;
  state = {
    id: 0,
    stage: 0,
    done: [] as number[],
    cash: 0,
    choice: 0,
    elapsed: 0,
    damage: 0,
  };
  dialog = false;
  mask = 0;
  message = "";
  timer = 0;
  constructor(json: unknown) {
    this.list = schema.parse(json);
  }
  get quest() {
    return this.list[this.state.id];
  }
  get step() {
    return this.quest?.steps[this.state.stage];
  }
  get target(): [number, number] {
    const s = this.step;
    if (!s) return [0, 0];
    if (!s.end) return s.at;
    const f = 1 - Math.abs(1 - (this.state.elapsed % 48) / 24);
    return [
      s.at[0] + (s.end[0] - s.at[0]) * f,
      s.at[1] + (s.end[1] - s.at[1]) * f,
    ];
  }
  get main() {
    return this.list.findIndex(
      (q, i) => !q.side && !this.state.done.includes(i),
    );
  }
  select(id: number) {
    if (
      this.state.done.includes(id) ||
      !(this.list[id]?.side || id === this.main)
    )
      return;
    if (id === this.state.id) return;
    Object.assign(this.state, { id, stage: 0, elapsed: 0, damage: 0 });
    this.dialog = false;
    this.mask = 0;
  }
  note(message: string) {
    this.message = message;
    this.timer = 3;
  }
  tick(dt: number, impact: boolean) {
    this.timer -= dt;
    if (!this.quest || this.dialog) return false;
    this.state.elapsed += dt;
    if (this.step.fragile && impact) this.state.damage += 34;
    if (
      this.state.elapsed > (this.quest.limit ?? Infinity) ||
      this.state.damage >= 100
    ) {
      Object.assign(this.state, { stage: 0, elapsed: 0, damage: 0 });
      return true;
    }
    return false;
  }
  interact(x: number, z: number, ride: number, speed: number) {
    if (!this.step) return "far";
    const [a, b] = this.target;
    if (Math.hypot(x - a, z - b) > this.step.radius) return "far";
    if (this.step.vehicle && !ride) return "vehicle";
    if (this.step.park && (ride !== 1 || Math.abs(speed) > 0.55)) return "park";
    this.dialog = true;
    return "ok";
  }
  answer(i = 0) {
    if (!this.dialog) return false;
    const s = this.step;
    if (s.circuit && i < 3) {
      this.mask ^= 1 << i;
      return false;
    }
    if (s.choices && (i < 0 || i >= s.choices.length)) return false;
    if (
      (s.mask !== undefined && this.mask !== s.mask) ||
      (s.answer !== undefined && i !== s.answer) ||
      (s.recall && i !== this.state.choice)
    )
      return false;
    if (s.remember) this.state.choice = i;
    this.dialog = false;
    this.mask = 0;
    this.state.elapsed = 0;
    if (++this.state.stage === this.quest.steps.length) {
      this.state.done.push(this.state.id);
      this.state.cash += this.quest.reward;
      this.note("+ " + this.quest.reward + " €");
      const next = this.main;
      this.state.id =
        next === -1
          ? this.list.findIndex((q, j) => !this.state.done.includes(j))
          : next;
      this.state.stage = 0;
    }
    return true;
  }
}
