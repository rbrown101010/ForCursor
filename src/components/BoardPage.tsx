import { Kanban } from "./Kanban";
import { MetricsStrip } from "./MetricsStrip";
import { SectionHeading } from "./ui";

const weekLabel = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric" }).format(new Date());

export function BoardPage() {
  return (
    <>
      <SectionHeading
        title="Board"
        description={`Week of ${weekLabel}. Drag cards between columns, click a card to edit. Agents write to the same board.`}
      />
      <MetricsStrip />
      <Kanban board="week" />
    </>
  );
}
