import fs from 'node:fs';
import path from 'node:path';

/** Session temp files: `<title>.<yyyyMMdd-HHmmss>.wiki`. */
const TEMP_NAME = /\.\d{8}-\d{6}\.wiki$/u;
/** Section-editing leftovers: `<title>.s<N>.<yyyyMMdd-HHmmss>.wiki`. */
const LEGACY_SECTION_NAME = /\.s(?:\d+|new)\.\d{8}-\d{6}\.wiki$/u;
/** Merge sidecars: `<title>.<yyyyMMdd-HHmmss>.wiki.base|local|remote`. */
const SIDECAR_NAME = /^(.+\.\d{8}-\d{6}\.wiki)\.(?:base|local|remote)$/u;

/** Ignore files created recently; a live session may still be registering. */
const MIN_AGE_MS = 60_000;

/** Unlink a stale temp file; recent writes may belong to a starting session. */
async function unlinkOld(fsPath: string, removed: string[]): Promise<void> {
  try {
    const stat = await fs.promises.stat(fsPath);
    if (Date.now() - stat.mtimeMs < MIN_AGE_MS) return;
    await fs.promises.unlink(fsPath);
    removed.push(fsPath);
  } catch {}
}

/**
 * Delete temp files under the session root that no session references, plus
 * the base/merge sidecars of session files that no longer exist. Only files
 * matching the temp naming scheme are touched, and only once they are old
 * enough that no in-flight session can own them.
 */
export async function removeOrphanTemps(
  root: string | undefined,
  keep: Iterable<string>,
): Promise<string[]> {
  if (!root) return [];
  const keepPaths = new Set(keep);
  const removed: string[] = [];
  let hosts: fs.Dirent[];
  try {
    hosts = await fs.promises.readdir(root, {withFileTypes: true});
  } catch {
    return removed;
  }
  for (const host of hosts) {
    if (!host.isDirectory()) continue;
    const dir = path.join(root, host.name);
    let files: fs.Dirent[];
    try {
      files = await fs.promises.readdir(dir, {withFileTypes: true});
    } catch {
      continue;
    }
    for (const file of files) {
      if (!file.isFile()) continue;
      const fsPath = path.join(dir, file.name);
      const sidecar = SIDECAR_NAME.exec(file.name);
      if (sidecar) {
        const owner = path.join(dir, sidecar[1]);
        if (keepPaths.has(owner) || fs.existsSync(owner)) continue;
        await unlinkOld(fsPath, removed);
        continue;
      }
      if (!TEMP_NAME.test(file.name)) continue;
      if (LEGACY_SECTION_NAME.test(file.name)) continue;
      if (keepPaths.has(fsPath)) continue;
      await unlinkOld(fsPath, removed);
    }
  }
  return removed;
}
