export interface PlaybookItem {
  id: string;
  title: string;
  why: string;
  /** A sentence you could say in the interview. */
  say: string;
  /** Fundamentals slug for deeper reading. */
  link?: string;
}

export interface PlaybookSection {
  id: string;
  title: string;
  lead: string;
  items: PlaybookItem[];
}

export interface Playbook {
  sections: PlaybookSection[];
}
