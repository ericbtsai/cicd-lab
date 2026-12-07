import { describe, expect, it } from "vitest";
import { MAX_TITLE_LENGTH, TodoStore, ValidationError } from "../src/todos.js";

describe("TodoStore", () => {
  it("adds a todo with a trimmed title", () => {
    const store = new TodoStore();
    const todo = store.add("  buy milk  ");
    expect(todo).toMatchObject({ id: 1, title: "buy milk", done: false });
  });

  it("rejects empty titles", () => {
    expect(() => new TodoStore().add("   ")).toThrow(ValidationError);
  });

  it("rejects titles that are too long", () => {
    expect(() => new TodoStore().add("x".repeat(MAX_TITLE_LENGTH + 1))).toThrow(ValidationError);
  });

  it("rejects non-string titles", () => {
    expect(() => new TodoStore().add(42)).toThrow(ValidationError);
  });

  it("toggles done and back", () => {
    const store = new TodoStore();
    const { id } = store.add("walk dog");
    expect(store.toggle(id)?.done).toBe(true);
    expect(store.toggle(id)?.done).toBe(false);
  });

  it("returns undefined when toggling a missing id", () => {
    expect(new TodoStore().toggle(999)).toBeUndefined();
  });
});
