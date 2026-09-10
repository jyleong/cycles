type Listener = () => void;

const listeners = new Set<Listener>();
let version = 0;

export function notifyRemindersChanged(): void {
  version += 1;
  for (const listener of listeners) listener();
}

export function subscribeReminders(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function remindersVersion(): number {
  return version;
}
