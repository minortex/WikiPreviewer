import * as vscode from 'vscode';
import type {SessionMeta} from './manager';

/** Command that opens the workbench merge editor for a conflicted session. */
export const OPEN_MERGE_EDITOR_COMMAND = 'wiki-previewer.openMergeEditor';

/**
 * Code lens shown above a conflicted session file, mirroring the git flow:
 * nothing opens on its own, the user chooses to switch to the merge editor.
 */
export function mergeLensProvider(
  lookup: (fsPath: string) => SessionMeta | undefined,
  onDidChangeCodeLenses: vscode.Event<void>,
): vscode.CodeLensProvider {
  return {
    onDidChangeCodeLenses,
    provideCodeLenses(document) {
      const meta = lookup(document.uri.fsPath);
      if (!meta?.mergePending) return [];
      return [
        new vscode.CodeLens(new vscode.Range(0, 0, 0, 0), {
          title: vscode.l10n.t('Resolve in Merge Editor'),
          command: OPEN_MERGE_EDITOR_COMMAND,
          arguments: [document.uri.fsPath],
        }),
      ];
    },
  };
}
