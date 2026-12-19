import data from '@content/system-design/playbook/playbook.json';
import type { Playbook } from './types';

/** The interview playbook, bundled from content/playbook/playbook.json. */
export const playbook = data as Playbook;

export const playbookSection = (id: string) => playbook.sections.find((s) => s.id === id);
