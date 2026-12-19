/** Content contracts. Everything in /content must match these shapes (enforced by scripts/validate-content.mjs). */

export interface Fundamental {
  slug: string;
  title: string;
  summary: string;
  category: string;
  order: number;
  body: string;
}

export interface FundamentalCategory {
  name: string;
  items: Fundamental[];
}

/** The angle an interviewer probes from. Used to group reasoning on each component. */
export type Pillar = 'api' | 'scale' | 'failure' | 'rate-limit' | 'consistency' | 'data' | 'performance' | 'security' | 'observability' | 'operations' | 'ownership';

export interface DesignConcern {
  pillar: Pillar;
  text: string;
}

/** One principle of a well-built system and how this design meets it. */
export interface DesignChecklistItem {
  id: string;
  title: string;
  how: string;
  nodes: string[];
}

export interface DesignNodeSpec {
  id: string;
  /** Key in the component catalog (src/features/canvas/catalog). */
  kind: string;
  label: string;
  x: number;
  y: number;
  tech?: string;
  why?: string;
  alternatives?: string[];
  tradeoffs?: string[];
  /** Reasoning grouped by pillar: versioning, failure handling, scaling, rate limits… */
  concerns?: DesignConcern[];
}

export interface DesignEdgeSpec {
  id: string;
  from: string;
  to: string;
  label?: string;
  async?: boolean;
}

export interface DesignFlow {
  id: string;
  name: string;
  description?: string;
  steps: { edge: string; text: string }[];
}

export interface SystemDesignSpec {
  nodes: DesignNodeSpec[];
  edges: DesignEdgeSpec[];
  flows?: DesignFlow[];
  checklist?: DesignChecklistItem[];
}

export type SystemStatus = 'ready' | 'draft' | 'planned';

export interface SystemMeta {
  slug: string;
  title: string;
  summary: string;
  examples: string[];
  status: SystemStatus;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  tags: string[];
  requirements: { functional: string[]; nonFunctional: string[] };
  relatedFundamentals: string[];
}

export interface SystemEntry {
  meta: SystemMeta;
  notes?: string;
  design?: SystemDesignSpec;
}
