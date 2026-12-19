/** Pod states in the cluster panel: old version, new version starting, new ready, old terminating. */
export type Pod = 'v1' | 'v2-pull' | 'v2-ready' | 'v1-stop';

export interface Step {
  actor: string;
  title: string;
  text: string;
  /** Index into STAGES that is active, or -1. */
  stage: number;
  pods: Pod[];
  registry?: string;
}

export const STAGES = ['Lint', 'Build', 'Unit', 'Integration', 'E2E', 'Image → registry', 'Deploy staging', 'Deploy prod'];

const v1: Pod[] = ['v1', 'v1', 'v1'];

export const STEPS: Step[] = [
  { actor: 'You', title: 'Push a commit to a feature branch', text: 'You push to `feat/RIDE-142`. GitLab sees `.gitlab-ci.yml` and creates a pipeline. A GitLab Runner (a worker machine or a pod in a cluster) picks up each job and runs it in a fresh container.', stage: -1, pods: v1 },
  { actor: 'Runner', title: 'Lint & type-check', text: 'Fast, cheap checks run first so a typo fails in seconds, not after a 10-minute build. Fail fast is the reason stages are ordered.', stage: 0, pods: v1 },
  { actor: 'Runner', title: 'Build', text: '`npm ci` (dependencies cached between pipelines) and compile. The output is saved as an artifact for later jobs.', stage: 1, pods: v1 },
  { actor: 'Runner', title: 'Unit tests', text: 'Jest runs in isolation — no network, no DB. Coverage report attached to the MR.', stage: 2, pods: v1 },
  { actor: 'Runner', title: 'Integration tests', text: 'The job spins up real dependencies as `services:` (e.g. postgres:16, redis:7 containers next to the test container) and runs Supertest against the app wired to them.', stage: 3, pods: v1 },
  { actor: 'Runner', title: 'End-to-end tests', text: 'The app is started (often a docker-compose of the service + deps) and Cypress drives a browser through key journeys. Green on every stage = the MR can be merged.', stage: 4, pods: v1 },
  { actor: 'Reviewer', title: 'Merge request approved → merged to main', text: '`main` is a protected branch: no direct pushes, merge only via MR with approvals and a green pipeline. The merge (often squash) creates a new commit on main, which triggers the main-branch pipeline — all checks run again on the merged result.', stage: 4, pods: v1 },
  { actor: 'Runner', title: 'Build the Docker image and push it', text: '`docker build` uses the Dockerfile to package the app. The image is tagged with the commit SHA (`api:3f9a1c2`, immutable) and pushed to the private registry (GitLab Container Registry or ECR). Nothing is deployed yet — the image is just stored.', stage: 5, pods: v1, registry: 'api:3f9a1c2' },
  { actor: 'CD job', title: 'Deploy to staging: change the desired state', text: 'The deploy job does not copy code onto servers. It tells Kubernetes "the Deployment should now run image api:3f9a1c2" (`helm upgrade` / `kubectl set image`, or a GitOps tool like Argo CD noticing the new tag in a manifests repo). Kubernetes stores that desired state.', stage: 6, pods: v1, registry: 'api:3f9a1c2' },
  { actor: 'Kubernetes', title: 'Rolling update starts: nodes PULL the image', text: 'The Deployment creates a new ReplicaSet. The scheduler places a new pod on a node; that node’s kubelet pulls api:3f9a1c2 from the registry (the cluster pulls — the pipeline never pushes to pods) using an image-pull secret.', stage: 6, pods: ['v1', 'v1', 'v1', 'v2-pull'], registry: 'api:3f9a1c2' },
  { actor: 'Kubernetes', title: 'Readiness probe passes → traffic shifts', text: 'Only when the new pod’s readiness probe (e.g. GET /health/ready) passes does the Service send it traffic. Then one old pod is terminated (SIGTERM → graceful shutdown). maxSurge / maxUnavailable control the pace.', stage: 6, pods: ['v1', 'v1', 'v1-stop', 'v2-ready'], registry: 'api:3f9a1c2' },
  { actor: 'Kubernetes', title: 'Repeat until every pod is new', text: 'Pod by pod, old replicas are replaced. Zero downtime because there is always enough ready capacity. If a new pod never becomes ready, the rollout stalls and old pods keep serving.', stage: 6, pods: ['v2-ready', 'v2-ready', 'v2-ready'], registry: 'api:3f9a1c2' },
  { actor: 'You', title: 'Click “Deploy production” (manual gate)', text: 'The prod job is `when: manual` and limited to protected environments. Same image — never rebuilt — so what you tested is exactly what ships. A release tag like v1.8.0 (semantic versioning) marks it.', stage: 7, pods: ['v2-ready', 'v2-ready', 'v2-ready'], registry: 'api:3f9a1c2 · v1.8.0' },
  { actor: 'On-call', title: 'Something is wrong? Roll back', text: 'Re-deploy the previous image tag (re-run the old pipeline’s deploy job, `helm rollback`, or `kubectl rollout undo`). Because images are immutable and tagged, rollback is just another rolling update.', stage: 7, pods: v1, registry: 'api:prev' },
];
