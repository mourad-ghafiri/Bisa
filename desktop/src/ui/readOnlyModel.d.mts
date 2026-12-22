/** How a text control stands: disabled, read, and whether its caller's editing handlers are kept from running. */
export interface TextControlState {
  disabled: boolean;
  readOnly: boolean;
  /** The scope turned a disabled control into a read one: none of the caller's editing handlers runs. */
  silent: boolean;
}
/** Inside a read-only scope a text control its caller disabled is read instead; outside one it is as its caller set it. */
export declare function textControlState(asked?: { disabled?: boolean; readOnly?: boolean } | null, scoped?: boolean): TextControlState;
