import { describe, expect, it } from 'vitest';
import {
  importedFileRole,
  inferFileRole,
} from '../src/features/lobby/javaFileImport';

describe('the role of an imported file', () => {
  it('follows the name of its class', () => {
    expect(importedFileRole('Solution')).toBe('EDITABLE');
    expect(importedFileRole('PublicTests')).toBe('VISIBLE_TEST');
    expect(importedFileRole('zajecia.HiddenTests')).toBe('HIDDEN_TEST');
  });

  it("keeps the task's own nodes from being changed: the tests build them", () => {
    for (const name of ['ListNode', 'TreeNode', 'Node', 'zajecia.ListNode'])
      expect(importedFileRole(name)).toBe('READ_ONLY');
    // Only those three: any other class may well be the one to write.
    for (const name of ['NodeCounter', 'MyListNode', 'Punkt'])
      expect(importedFileRole(name)).toBe('EDITABLE');
    // Begun by hand, it is a class to write.
    expect(inferFileRole('Node')).toBe('EDITABLE');
  });
});
