import {
  analyze,
  localsAt,
  methodAt,
} from '../../../features/workspace/java/analyzer';
import { diagnose } from '../../../features/workspace/java/diagnostics';
import { localType, Universe } from '../../../features/workspace/java/infer';
import { jdkClasses } from '../../../features/workspace/java/jdk';
import {
  isPrimitive,
  typeString,
} from '../../../features/workspace/java/types';
import type { EngineReport } from './firstReport';

/**
 * What the lobby editor's engine knows at the caret, worked out anew and timed: the variables in
 * reach with their types, the method around and the errors in the file.
 */
export function engineReport(source: string, offset: number): EngineReport {
  const started = performance.now();
  const model = analyze(source);
  const universe = new Universe(model);
  const names = localsAt(model, offset)
    .sort((a, b) => a.nameStart - b.nameStart)
    .map((local) => {
      const type = localType({ model, universe, offset }, local);
      const known =
        type && (isPrimitive(type) || universe.resolve(type.name, offset));
      return {
        name: local.name,
        type: known ? typeString(type) : undefined,
      };
    });
  const method = methodAt(model, offset);
  const errors = diagnose(source).filter(
    ({ severity }) => severity === 'error',
  ).length;
  return {
    names,
    method: method && {
      name: method.name,
      returns: typeString(method.returnType),
    },
    errors,
    ms: performance.now() - started,
  };
}

/** What `library` says, counted. */
export function libraryKnown() {
  const classes = jdkClasses();
  return {
    classes: classes.length,
    methods: classes.reduce((sum, { methods }) => sum + methods.length, 0),
  };
}
