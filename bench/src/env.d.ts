/// <reference types="vite/client" />

export {}

declare global {
  interface Window {
    __pageTiming?: unknown
    __pageTimingError?: string
    __vaporBench?: {
      n: number
      runSerial: (count: number) => Promise<unknown>
      runBurst: (count: number) => Promise<unknown>
      measureFrames: (durationMs: number) => Promise<unknown>
    }
  }
}
