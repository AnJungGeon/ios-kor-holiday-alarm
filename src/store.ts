import 'expo-sqlite/localStorage/install';
import { useSyncExternalStore } from 'react';
import type { Alarm, DayOff, Reservation } from './core/schedule.ts';
import seed from './holidays.seed.json';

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
  holidaysAt: number; // 마지막으로 받은 시각. 0 이면 앱에 들어 있던 데이터
  holidayError?: string;
  snoozes: Reservation[]; // 다시 알림으로 새로 맞춘 알람
  seenAt: number; // 이 시각까지 울린 알람은 다시 알림을 묻지 않는다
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
  // 받아 온 적이 없으면 앱을 새로 깔 때 함께 온 데이터를 쓴다.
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
