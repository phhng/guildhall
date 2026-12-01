import { create } from 'zustand';

export type NotificationKind = 'error' | 'success';
type NotificationPhase = 'visible' | 'leaving';

export interface Notification {
  id: number;
  message: string;
  kind: NotificationKind;
  phase: NotificationPhase;
}

interface NotificationState {
  notification: Notification | null;
  show(message: string, kind?: NotificationKind): void;
  dismiss(): void;
}

let sequence = 0;
let hideTimer: ReturnType<typeof setTimeout> | null = null;
let removeTimer: ReturnType<typeof setTimeout> | null = null;

function clearTimers() {
  if (hideTimer) clearTimeout(hideTimer);
  if (removeTimer) clearTimeout(removeTimer);
  hideTimer = null;
  removeTimer = null;
}

export const useNotification = create<NotificationState>((set, get) => ({
  notification: null,
  show: (message, kind = 'error') => {
    clearTimers();
    const id = ++sequence;
    set({ notification: { id, message, kind, phase: 'visible' } });
    hideTimer = setTimeout(() => {
      set((state) => state.notification?.id === id
        ? { notification: { ...state.notification, phase: 'leaving' } }
        : state);
    }, 2500);
    removeTimer = setTimeout(() => {
      set((state) => state.notification?.id === id ? { notification: null } : state);
    }, 2780);
  },
  dismiss: () => {
    const current = get().notification;
    if (!current || current.phase === 'leaving') return;
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = null;
    set({ notification: { ...current, phase: 'leaving' } });
    if (removeTimer) clearTimeout(removeTimer);
    removeTimer = setTimeout(() => {
      set((state) => state.notification?.id === current.id ? { notification: null } : state);
      removeTimer = null;
    }, 280);
  },
}));
