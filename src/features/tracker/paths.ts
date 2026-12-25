export const trackPath = {
  home: '/track',
  scout: '/track/scout',
  targets: '/track/targets',
  insights: '/track/insights',
  /** The journal and resume live in Me; older links still land there. */
  journal: '/me/experience',
  resume: '/me/resume',
  app: (id: string) => `/track/app/${id}`,
};
