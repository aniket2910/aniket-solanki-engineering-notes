// Resume templates: one description of the layout that both the on-screen preview and the PDF
// follow, so what you see is what you download. All are single column with real text (ATS-safe).

export type TemplateId = 'classic' | 'compact' | 'traditional';

export interface ResumeTemplate {
  id: TemplateId;
  name: string;
  blurb: string;
  /** Paper size, and margins in points (left and right, then top and bottom). */
  page: 'a4' | 'letter';
  margin: { x: number; y: number };
  font: 'sans' | 'serif';
  /** Font sizes in points. */
  size: { name: number; body: number; heading: number; contact: number };
  /** Name and contact line: centred or flush left. */
  align: 'center' | 'left';
  /** The name in capitals, and a rule under the whole header. */
  nameUpper: boolean;
  headerRule: boolean;
  /** Links in the contact line: ink with an underline, or blue. */
  links: 'ink' | 'blue';
  /** Section headings: underlined capitals, or bold capitals without a rule. */
  heading: 'rule' | 'plain';
  summaryTitle: string;
  /** Body text flush to both margins. */
  justify: boolean;
  /**
   * split: "Title, Company, Place" with dates on the right. inline: "Title | Company, Place | dates".
   * pipe: "Title | Company – Place | dates".
   */
  roleLine: 'split' | 'inline' | 'pipe';
  /** "March 2021 to June 2023" or "Mar 2021 - Jun 2023". */
  dates: 'long' | 'short';
  /** Skill lines wrap under their items (a hanging indent), or back to the margin. */
  skillsHang: boolean;
  /**
   * Education lines become bullets with the part before the first " | " in bold, and the part of
   * an achievement before its first ": " is bold too.
   */
  leadBold: boolean;
}

const BASE: Omit<ResumeTemplate, 'id' | 'name' | 'blurb'> = {
  page: 'a4',
  margin: { x: 40, y: 40 },
  font: 'sans',
  size: { name: 18, body: 10, heading: 11, contact: 9.5 },
  align: 'center',
  nameUpper: false,
  headerRule: false,
  links: 'ink',
  heading: 'rule',
  summaryTitle: 'Summary',
  justify: false,
  roleLine: 'split',
  dates: 'long',
  skillsHang: true,
  leadBold: false,
};

export const TEMPLATES: ResumeTemplate[] = [
  {
    ...BASE,
    id: 'classic',
    name: 'Classic',
    blurb: 'Centred header, underlined section headings, dates on the right.',
  },
  {
    ...BASE,
    id: 'compact',
    name: 'Compact',
    blurb: 'Header on the left, plain headings, each role on one line. Fits more on one page.',
    align: 'left',
    heading: 'plain',
    roleLine: 'inline',
    size: { name: 16, body: 9.5, heading: 10.5, contact: 9 },
  },
  {
    ...BASE,
    id: 'traditional',
    name: 'Traditional',
    blurb: 'Times on US Letter with narrow margins: capitalised name, blue links, ruled headings, justified text, each role on one line.',
    page: 'letter',
    margin: { x: 14.4, y: 36 },
    font: 'serif',
    size: { name: 16, body: 11, heading: 12, contact: 10 },
    nameUpper: true,
    headerRule: true,
    links: 'blue',
    summaryTitle: 'Profile summary',
    justify: true,
    roleLine: 'pipe',
    dates: 'short',
    skillsHang: false,
    leadBold: true,
  },
];

export const templateOf = (id: string) => TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
