/** The engine's one verb by its state: Pause while it runs, Resume while paused; shut, with a reason, until the node has said which. */
export declare function engineVerb(paused: boolean | null | undefined, busy: boolean): { verb: "pause" | "resume"; disabled: boolean; reason: string | null };

/** *Restart the node*, offered only where the app runs the node; the reason where it does not. */
export declare function restartDoor(managed: boolean): { disabled: boolean; reason: string | null };

/** One place the node names: where it answers, where its data or its logs live. */
export interface NodePlace {
  key: "address" | "data" | "logs";
  label: string;
  value: string;
}

/** Where the node is (`GET /node`), a row per place it named. */
export declare function nodePlaces(info: { listen?: string | null; socket?: string | null; data_dir?: string | null; logs_dir?: string | null } | null | undefined): NodePlace[];
