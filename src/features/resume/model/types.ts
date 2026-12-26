// One resume as you edit it: a header, sections in your order, and how the page looks. It is stored
// inside its version, so changing it never touches your saved experience, and the other way round.

export interface Line {
  id: string;
  text: string;
}

/** Text shown on the page and the address it opens. An empty address is plain text. */
export interface TextLink {
  id: string;
  text: string;
  href: string;
}

/** A job, a project or anything else with a title, dates, links and bullets. */
export interface Entry {
  id: string;
  title: string;
  /** Company and place, or a short tagline. */
  place: string;
  /** Free text, for example "Jan 2024 - Present". */
  dates: string;
  links: TextLink[];
  bullets: Line[];
}

export type SectionKind = 'text' | 'entries' | 'lines';

/** `kind` says which of text, entries or lines the section uses. */
export interface Section {
  id: string;
  kind: SectionKind;
  heading: string;
  /** Kept, but left off the page. */
  hidden: boolean;
  text: string;
  entries: Entry[];
  lines: Line[];
  /** For lines: show dots, and print the part before ":" or " | " in bold. */
  dots: boolean;
  boldLead: boolean;
}

/** Sizes, gaps and margins are in points (72 to an inch). */
export interface PageStyle {
  paper: 'a4' | 'letter';
  font: 'serif' | 'sans';
  align: 'center' | 'left';
  size: number;
  nameSize: number;
  lineHeight: number;
  sectionGap: number;
  bulletGap: number;
  marginX: number;
  marginTop: number;
  marginBottom: number;
  upperName: boolean;
  headingRule: boolean;
  blueLinks: boolean;
  justify: boolean;
  datesRight: boolean;
}

export interface ResumePage {
  name: string;
  contact: TextLink[];
  sections: Section[];
  style: PageStyle;
}
