/**
 * Files that live next to a session temp file:
 * - `.base` holds the document the session started from, the common ancestor
 *   for the three-way merge editor;
 * - `.local` / `.remote` are snapshots used as the merge inputs, because the
 *   merge result (the session file itself) must not be one of its own inputs.
 */

export function sessionBasePath(fsPath: string): string {
  return `${fsPath}.base`;
}

export function sessionMergeInputPaths(fsPath: string): {
  local: string;
  remote: string;
} {
  return {local: `${fsPath}.local`, remote: `${fsPath}.remote`};
}

export function listSessionSidecars(fsPath: string): string[] {
  const {local, remote} = sessionMergeInputPaths(fsPath);
  return [sessionBasePath(fsPath), local, remote];
}
