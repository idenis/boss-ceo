import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'BOSS Draw — Diagramming by Cintrico',
  description: 'Free diagramming and whiteboarding. Architecture, UML, BPMN, ERD, org charts. Powered by draw.io.',
};

export default function DrawPage() {
  return (
    <iframe
      src="https://embed.diagrams.net/?embed=1&ui=min&spin=0&proto=json&libraries=1&configure=1&noSaveBtn=1&noExitBtn=1"
      className="w-full h-full border-none"
      allow="clipboard-write"
    />
  );
}
