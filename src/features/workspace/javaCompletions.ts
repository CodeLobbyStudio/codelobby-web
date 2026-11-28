import type { CompletionItem } from 'vscode-languageserver-types';

const internalPackage = /(?:^|[\s(])(?:com\.sun|sun|jdk\.internal)(?:\.|$)/i;

/** JDT LS labels: "name - package" or label details. */
export function completionText(item: CompletionItem) {
  const match = /^(.*?)\s+[–-]\s+((?:\w+\.)+\w+)\s*$/.exec(item.label);
  return {
    name: match?.[1] ?? item.label,
    packageName: item.labelDetails?.description ?? match?.[2],
    signature: item.labelDetails?.detail,
  };
}

/** JDT LS items the editor shows: no internal JDK packages, no keywords or snippets after a dot. */
export function acceptsJavaCompletion(item: CompletionItem, member: boolean) {
  return (
    [
      item.label,
      item.detail,
      item.labelDetails?.description,
      ...(item.additionalTextEdits ?? []).map((edit) => edit.newText),
    ].every((text) => !text || !internalPackage.test(text)) &&
    (!member || (item.kind !== 14 && item.kind !== 15))
  );
}
