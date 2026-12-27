import type { Track } from './model/types';

export const planPath = {
  home: '/plan',
  levels: '/plan/levels',
  setup: '/plan/setup',
  session: (track: Track) => `/plan/session/${track}`,
};
