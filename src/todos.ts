export interface Todo {
  id: number;
  title: string;
  done: boolean;
  createdAt: string;
}

export const MAX_TITLE_LENGTH = 200;

export class ValidationError extends Error {}

/** In-memory store. Good enough for a lab; swap for a database later. */
export class TodoStore {
  private items = new Map<number, Todo>();
  private nextId = 1;

  list(): Todo[] {
    return [...this.items.values()];
  }

  get(id: number): Todo | undefined {
    return this.items.get(id);
  }

  add(rawTitle: unknown): Todo {
    if (typeof rawTitle !== "string") {
      throw new ValidationError("title must be a string");
    }
    const title = rawTitle.trim();
    if (title.length === 0) {
      throw new ValidationError("title must not be empty");
    }
    if (title.length > MAX_TITLE_LENGTH) {
      throw new ValidationError(`title must be at most ${MAX_TITLE_LENGTH} characters`);
    }
    const todo: Todo = { id: this.nextId++, title, done: false, createdAt: new Date().toISOString() };
    this.items.set(todo.id, todo);
    return todo;
  }

  toggle(id: number): Todo | undefined {
    const todo = this.items.get(id);
    if (!todo) return undefined;
    todo.done = !todo.done;
    return todo;
  }
}
