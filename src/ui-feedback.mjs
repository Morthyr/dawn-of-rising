const activeTimers = new WeakMap();

export function showTimedMessage(element, message, duration = 2500) {
  const previousTimer = activeTimers.get(element);
  if (previousTimer !== undefined) {
    clearTimeout(previousTimer);
  }
  element.textContent = message;
  const timer = setTimeout(() => {
    element.textContent = "";
    activeTimers.delete(element);
  }, duration);
  activeTimers.set(element, timer);
}
