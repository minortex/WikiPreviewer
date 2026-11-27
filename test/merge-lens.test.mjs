import assert from 'node:assert/strict';
import test from 'node:test';
import Module, {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const vscodeMock = {
  l10n: {t: message => message},
  Range: class Range {
    constructor(startLine, startCharacter, endLine, endCharacter) {
      Object.assign(this, {startLine, startCharacter, endLine, endCharacter});
    }
  },
  CodeLens: class CodeLens {
    constructor(range, command) {
      Object.assign(this, {range, command});
    }
  },
};
const load = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'vscode') return vscodeMock;
  return load.call(this, request, parent, isMain);
};

const {mergeLensProvider, OPEN_MERGE_EDITOR_COMMAND} = require('../out/sessions/mergeLens.js');

test('no code lens without a pending conflict', () => {
  const provider = mergeLensProvider(() => ({fsPath: '/tmp/page.wiki'}), () => () => {});
  assert.deepEqual(provider.provideCodeLenses({uri: {fsPath: '/tmp/page.wiki'}}), []);
  assert.deepEqual(provider.provideCodeLenses({uri: {fsPath: '/tmp/other.wiki'}}), []);
});

test('a pending conflict offers the merge editor at the top of the file', () => {
  const provider = mergeLensProvider(
    fsPath => (fsPath === '/tmp/page.wiki' ? {fsPath, mergePending: true} : undefined),
    () => () => {},
  );
  const lenses = provider.provideCodeLenses({uri: {fsPath: '/tmp/page.wiki'}});
  assert.equal(lenses.length, 1);
  assert.equal(lenses[0].range.startLine, 0);
  assert.equal(lenses[0].command.command, OPEN_MERGE_EDITOR_COMMAND);
  assert.equal(lenses[0].command.title, 'Resolve in Merge Editor');
  assert.deepEqual(lenses[0].command.arguments, ['/tmp/page.wiki']);
});
