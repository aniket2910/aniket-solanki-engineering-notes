import type { Track } from './model/types';

export const planPath = {
  home: '/plan',
  levels: '/plan/levels',
  setup: '/plan/setup',
  tests: '/plan/tests',
  test: (id: string) => `/plan/test/${id}`,
  session: (track: Track) => `/plan/session/${track}`,
};
