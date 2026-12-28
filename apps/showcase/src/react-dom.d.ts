declare module 'react-dom' {
  /** Applies the updates made in `run` before it returns. */
  export function flushSync(run: () => void): void;
}
