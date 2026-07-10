import { describe, it, expect, vi } from 'vitest';
import { RefreshCoordinator } from '../src/refresh-coordinator';

describe('RefreshCoordinator', () => {
  it('runs a single task when not busy', async () => {
    const coordinator = new RefreshCoordinator();
    const task = vi.fn(async () => undefined);

    await coordinator.run(task);

    expect(task).toHaveBeenCalledTimes(1);
  });

  it('reuses the in-flight promise for concurrent calls', async () => {
    const coordinator = new RefreshCoordinator();
    let resolveTask: (() => void) | undefined;
    const task = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveTask = resolve;
        }),
    );

    const first = coordinator.run(task);
    const second = coordinator.run(task);

    expect(task).toHaveBeenCalledTimes(1);
    resolveTask?.();
    await Promise.all([first, second]);
  });

  it('allows a new run after the previous task completes', async () => {
    const coordinator = new RefreshCoordinator();
    const task = vi.fn(async () => undefined);

    await coordinator.run(task);
    await coordinator.run(task);

    expect(task).toHaveBeenCalledTimes(2);
  });
});
