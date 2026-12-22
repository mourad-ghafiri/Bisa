/**
 * The doors beside a node that is away (`nodeBootModel.nodeDoors`), ranked
 * (`doorRank`): the one act that brings the node back is the one button,
 * the log and the data folder are quiet, and the way out stands apart on a
 * line of its own, where a slip does not reach it. One component for every
 * place that says the node is away — the sidebar's card, the collapsed
 * rail's marker, the footer's read-out — so the way back is the same
 * wherever it is met. A door that did not work says which, and why, above
 * the doors.
 */

import { useState } from "react";
import { Button } from "../ui";
import { doorFailedWords, doorRank, doorWords, nodeDoors } from "./nodeBootModel.mjs";
import { useNodeBoot } from "./nodeBootStore";
import { openNodeDoor } from "./nodeDoors";

type Door = Parameters<typeof openNodeDoor>[0];

export function NodeDoors({ className }: { className?: string }) {
  const boot = useNodeBoot();
  const [said, setSaid] = useState<string | null>(null);
  const open = (door: Door) => {
    setSaid(null);
    openNodeDoor(door).catch((e: unknown) => setSaid(doorFailedWords(door, e)));
  };
  const doors = nodeDoors(boot) as Door[];
  const draw = (door: Door) => (
    // The text ink on every door: a quiet door's dim ink on the danger wash fell short of 4.5:1.
    <Button key={door} size="sm" variant={doorRank(door) === "lead" ? "default" : "ghost"} className="h-6 px-1.5 text-2xs text-text" onClick={() => open(door)}>
      {doorWords(door)}
    </Button>
  );
  return (
    <div className={className}>
      {said && <p className="mb-1.5 text-2xs text-danger">{said}</p>}
      <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5">
        {doors.filter((door) => doorRank(door) === "lead").map(draw)}
        {doors.filter((door) => doorRank(door) === "tool").map(draw)}
      </div>
      <div className="mt-0.5">{doors.filter((door) => doorRank(door) === "exit").map(draw)}</div>
    </div>
  );
}
