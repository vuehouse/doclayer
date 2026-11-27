/** Dot-square loader options. */
export type LoaderOptions = {
  /** Caption shown beside the loader. */
  label?: string;
  /** Animation interval in milliseconds. */
  interval?: number;
  /** Output stream. */
  stream?: NodeJS.WriteStream;
};

// Set the animation frames
const frames = [
  '\u280B',
  '\u2819',
  '\u2839',
  '\u2838',
  '\u283C',
  '\u2834',
  '\u2826',
  '\u2827',
  '\u2807',
  '\u280F',
] as const;

/**
 * Renders one frame: three fixed loader; the highlight cycles by color only.
 *
 * @param frame - Animation step.
 * @param label - Text after the dots.
 * @param color - Whether ANSI colors are enabled.
 */
function renderFrame(frame: number, label: string): string {
  const activeFrame = frame % frames.length;
  const indicatorRow = frames[activeFrame];
  return label ? `${indicatorRow} ${label}` : indicatorRow;
}

/**
 * Creates a terminal loader for long-running CLI work.
 *
 * @param options - Loader options.
 *
 * @example
 * const loader = createLoader({ label: 'Cloning...' });
 * loader.start();
 * await work();
 * loader.stop();
 */
function createLoader(options: LoaderOptions = {}) {
  const stream = options.stream ?? process.stderr;
  const frameInterval = options.interval ?? 200;
  const frameLabel = options.label ?? '';
  const isStreamEnabled = Boolean(stream.isTTY);
  let timer: ReturnType<typeof setInterval> | undefined;
  let frame = 0;
  let painted = false;
  return {
    /** Starts the animation on a TTY; no-op elsewhere. */
    start() {
      if (!isStreamEnabled) return;
      stream.write('\u001b[?25l');
      const paint = () => {
        const line = renderFrame(frame, frameLabel);
        if (painted) stream.write('\u001b[1A\u001b[2K\r');
        stream.write(`${line}\n`);
        painted = true;
        frame++;
      };
      paint();
      timer = setInterval(paint, frameInterval);
    },
    /** Stops the animation and clears the loader line. */
    stop() {
      if (!isStreamEnabled) return;
      if (timer) clearInterval(timer);
      timer = undefined;
      if (painted) stream.write('\u001b[1A\u001b[0J');
      painted = false;
      stream.write('\u001b[?25h');
    },
  };
}
/**
 * Runs async work behind the loader.
 *
 * @param log - Log message to display with the loader.
 * @param run - Work to await.
 */
export async function withLoader(log: string, run: () => Promise<void>) {
  const loader = createLoader({ label: log });
  loader.start();
  try {
    await run();
  } finally {
    loader.stop();
  }
}
