// The problems of the system design playground, in the order they are listed.

export interface PlaygroundProblem {
  slug: string;
  title: string;
  blurb: string;
  /** What you practise in it. */
  skills: string[];
}

export const playgroundPath = {
  home: '/read/system-design/playground',
  problem: (slug: string) => `/read/system-design/playground/${slug}`,
};

export const problems: PlaygroundProblem[] = [
  {
    slug: 'thundering-herd',
    title: 'Thundering herd',
    blurb: 'A cached item expires and thousands of requests reach the database together. Watch it break, then try six fixes.',
    skills: ['Caching', 'Database load', 'Trade-offs'],
  },
];
