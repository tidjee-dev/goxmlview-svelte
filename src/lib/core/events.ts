/**
 * Action dispatch (§10). The runtime carries `{action: dotted.name}`;
 * the application provides the implementation. Transport (HTTP, IPC,
 * in-process call) is entirely the application's choice — this registry
 * only routes names to handlers.
 *
 * Unknown actions throw instead of silently dropping: a misspelled
 * action name is always a wiring bug, never intent.
 */

export type ActionHandler = (action: string) => unknown;

export class ActionDispatcher {
  private readonly handlers = new Map<string, ActionHandler>();

  /** Register an action implementation. Re-registering throws: like the
   * Go registry, silent replacement would let import order change
   * behavior. */
  on(action: string, handler: ActionHandler): void {
    if (this.handlers.has(action)) {
      throw new Error(`action already registered: ${action}`);
    }
    this.handlers.set(action, handler);
  }

  /** Dispatch to the registered handler. Throws on unknown actions. */
  dispatch(action: string): unknown {
    const handler = this.handlers.get(action);
    if (!handler) {
      throw new Error(`unknown action: ${action}`);
    }
    return handler(action);
  }

  has(action: string): boolean {
    return this.handlers.has(action);
  }
}
