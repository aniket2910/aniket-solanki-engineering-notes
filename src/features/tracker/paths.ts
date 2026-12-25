export const trackPath = {
  home: '/track',
  scout: '/track/scout',
  targets: '/track/targets',
  insights: '/track/insights',
  /** The journal and resume moved to Me in 2.1.0; old links still land there. */
  journal: '/me/experience',
  resume: '/me/resume',
  app: (id: string) => `/track/app/${id}`,
};
