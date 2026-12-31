import type { JavaSuite } from './lobbyApi';

export const maxJavaFiles = 50;
export const maxJavaFileBytes = 256 * 1024;
export const maxJavaProjectBytes = 2 * 1024 * 1024;

export const javaValueTypes: readonly string[] = [
  'byte',
  'short',
  'int',
  'long',
  'char',
  'float',
  'double',
  'boolean',
  'Byte',
  'Short',
  'Integer',
  'Long',
  'Character',
  'Float',
  'Double',
  'Boolean',
  'String',
  'Object',
  'Number',
  'BigInteger',
  'BigDecimal',
  'Iterable',
  'Collection',
  'List',
  'ArrayList',
  'LinkedList',
  'Queue',
  'Deque',
  'ArrayDeque',
  'Set',
  'HashSet',
  'LinkedHashSet',
  'TreeSet',
  'Map',
  'HashMap',
  'LinkedHashMap',
  'TreeMap',
];

/** The calls of `Cases` that make one test each (Cases.java in the test server). */
export const caseCalls: readonly string[] = [
  'equal',
  'equalOne',
  'anyOrder',
  'anyOrderInside',
  'anyOf',
  'calls',
];

/** The method's name that stands for a whole class the participant writes (Cases.calls). */
export const designedClass = 'new';

export type JavaSuites = {
  javaPublicTests?: JavaSuite;
  javaHiddenTests?: JavaSuite;
};

export const caseIdPattern = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;

export function isJavaValueType(type: string) {
  const match = /^([A-Za-z]+)(?:\[\]){0,8}$/.exec(type);
  return !!match && javaValueTypes.includes(match[1]);
}
