// The desktop build swaps server/pgRepo.ts and server/memory/pgVectors.ts for this file (see
// build.mjs), so the app does not ship the `pg` driver. It never gets here: paths.ts removes
// DATABASE_URL before the server starts, so the server always picks the JSON files.

const unavailable = (): never => {
  throw new Error('Postgres is not available in the desktop app. It stores data in files.');
};

export const pgRepo = unavailable;
export const pgVectors = unavailable;
