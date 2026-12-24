import 'expo-sqlite/localStorage/install';
import { useSyncExternalStore } from 'react';
import type { Alarm, DayOff, Reservation } from '../core/types.ts';
import seed from '../holidays.seed.json';

export type SyncStatus = {
  permission: 'unsupported' | 'notDetermined' | 'denied' | 'authorized';
  coveredUntil?: number;
  limited?: boolean;
  count?: number;
  error?: string;
};

export type State = {
  alarms: Alarm[];
  personal: DayOff[];
  holidays: DayOff[];
  holidaysAt: number;
  holidayError?: string;
  snoozes: Reservation[];
  seenAt: number;
  status: SyncStatus;
};

const KEY = 'state';
const initial: State = {
  alarms: [],
  personal: [],
  holidays: seed,
  holidaysAt: 0,
  snoozes: [],
  seenAt: 0,
  status: { permission: 'notDetermined' },
};

function load(): State {
  const saved = localStorage.getItem(KEY);
  if (!saved) return initial;
  const state: State = { ...initial, ...JSON.parse(saved) };
  return state.holidaysAt ? state : { ...state, holidays: seed };
}

let state = load();
const listeners = new Set<() => void>();

export const getState = () => state;

export function setState(patch: Partial<State>) {
  state = { ...state, ...patch };
  localStorage.setItem(KEY, JSON.stringify(state));
  listeners.forEach((l) => l());
}

export const useStore = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getState,
    getState,
  );

export const bookedUntil = (s: SyncStatus) => (s.permission === 'authorized' ? (s.coveredUntil ?? 0) : 0);
