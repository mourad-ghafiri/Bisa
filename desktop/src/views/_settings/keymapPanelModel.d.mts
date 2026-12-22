/** A scope's name, in words, and when it is live; a scope this build does not know is shown by its id. */
export declare function scopeWords(when: string): { name: string; blurb: string };

/** A preset's name, as the select offers it. */
export declare function presetName(preset: string): string;

/** What a row's last cell offers: a fixed command nothing, the recording row its way out, any other row its acts. */
export declare function rowDoors(
  binding: { id: string; always?: boolean; chord: string | null; source: string },
  recording: string | null,
): { fixed: boolean; cancel: boolean; record: boolean; unbind: boolean; reset: boolean };
