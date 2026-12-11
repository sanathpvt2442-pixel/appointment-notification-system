/**
 * Actions object for ws-primitive-bindings (3-file standard).
 * Maps incoming WebSocket event types directly to UI state callbacks.
 */
export function createWsActions({ onState, onCalled, onConnection }) {
  return {
    onOpen: () => {
      onConnection?.({ connected: true, label: "Live Sync Active" });
    },
    onSnapshot: (payload) => {
      onState?.(payload);
    },
    onStateUpdate: (payload) => {
      onState?.(payload);
    },
    onAppointmentCalled: (payload) => {
      onState?.(payload);
      onCalled?.(payload.appointment || payload.currentCalled, payload);
    },
    onError: () => {
      onConnection?.({ connected: false, label: "Connection Error" });
    },
    onClose: () => {
      onConnection?.({ connected: false, label: "Reconnecting..." });
    },
  };
}
