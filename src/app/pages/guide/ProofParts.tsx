import type { ReactNode } from 'react';

/** A statement set apart, as in a book: its kind, what it says, and under it the proof. */
export function Claim({
  kind,
  children,
  proof,
}: {
  kind: string;
  children: ReactNode;
  proof?: ReactNode;
}) {
  return (
    <div className="proof-claim">
      <div className="proof-statement">
        <strong className="proof-kind">{kind}.</strong> {children}
      </div>
      {proof && (
        <div className="proof-proof">
          <p className="proof-word">Dowód</p>
          {proof}
        </div>
      )}
    </div>
  );
}

export function Formula({ children }: { children: ReactNode }) {
  return <p className="proof-formula">{children}</p>;
}

/** A letter with its number: t with a small i. */
export function V({ of, at }: { of: string; at?: string }) {
  return (
    <var>
      {of}
      {at && <sub>{at}</sub>}
    </var>
  );
}
