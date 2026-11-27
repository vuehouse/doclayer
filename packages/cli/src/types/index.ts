/** Arguments for the init command. */
export type InitArgs = Partial<{
  /** Directory to clone the boilerplate into. */
  dir: string;
  /** Clone over HTTPS instead of SSH. */
  https: boolean;
}>;
