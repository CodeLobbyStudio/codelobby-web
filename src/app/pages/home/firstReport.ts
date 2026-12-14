export type EngineReport = {
  /** Variables in reach of the caret; without a type while the engine cannot tell it. */
  names: readonly { name: string; type?: string }[];
  method?: { name: string; returns: string };
  errors: number;
  /** Something is being written now, by the show or by the visitor: half a line proves nothing. */
  writing?: 'show' | 'visitor';
  /** How long it took, in milliseconds; none before the editor is here. */
  ms?: number;
};

/** What the engine says about the code the editor starts with. */
export const firstReport: EngineReport = {
  names: [
    { name: 'runs', type: 'List<Run>' },
    { name: 'byTime', type: 'Comparator<Run>' },
    { name: 'byPlayer', type: 'Map<String, List<Run>>' },
    { name: 'best', type: 'List<Run>' },
  ],
  method: { name: 'ranking', returns: 'List<String>' },
  errors: 0,
};
