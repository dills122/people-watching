export const SECOND: number
export const MINUTE: number
export const HOUR: number
export const DAY: number

export type SeedMode = 'persistent' | 'session'
export interface SeedHandle {
  readonly seed: string
  readonly mode: SeedMode | 'memory'
  /** Returns false if the seed has already been removed or replaced. */
  clear(): Promise<boolean>
}
export function openSeed(key: string, mode?: SeedMode): Promise<SeedHandle>

export interface WorldEvent<Data = unknown> {
  id: string
  type: string
  start: number
  end: number
  data: Data | null
}
export type ActiveEvent<D = unknown> = WorldEvent<D> & { progress: number }

interface Moment<S, D> {
  time: number
  day: number
  dayProgress: number
  state: S
  active: ActiveEvent<D>[]
}

interface Choices {
  random(key: string): number
  pick<T>(key: string, items: readonly T[]): T
}
interface Clock {
  phase(period: number): number
  drift(key: string, period: number): number
}
interface Schedule<D> {
  after(type: string, delay: number, data?: D, duration?: number): void
}

type Context<S, D> = Moment<S, D> & Clock & Choices
type Hook<S, D> = Context<S, D> & Schedule<D> & { event: WorldEvent<D> }
type Timing = number | readonly [number, number]

export interface Rule<S, D = unknown> {
  /** Offset from the beginning of each day. Omit to trigger only through after(). */
  at?: Timing
  duration?: Timing
  chance?: number
  cooldown?: number
  data?(ctx: Context<Readonly<S>, D>): D
  when?(ctx: Context<Readonly<S>, D> & { data: D | null }): boolean
  start?(ctx: Hook<S, D>): void
  end?(ctx: Hook<S, D>): void
}

export interface WorldOptions<S, Signals, D = unknown> {
  seed?: string
  /** First day boundary, in integer milliseconds since the Unix epoch. */
  epoch: number
  dayLength?: number
  maxSteps?: number
  checkpoints?: CheckpointOptions
  checkpoint?: Checkpoint
  initial?: S | ((choices: Choices) => S)
  rules?: Record<string, Rule<S, D>>
  plan?(ctx: Context<S, D> & Schedule<D>): void
  signals?(ctx: Moment<Readonly<S>, D> & Clock): Signals
}

export interface CheckpointOptions {
  key: string
  revision: string
  /** Number of recent samples retained. Default 8. */
  keep?: number
  /** Simulated milliseconds between automatic saves. Default one world day. */
  interval?: number
}
export interface Checkpoint {
  readonly time: number
  readonly identity: string
  readonly data: string
  readonly checksum: number
}
export interface ReplayOptions {
  /** Hard cap on total work across all batches. Defaults to maxSteps. */
  budget?: number
  batchSize?: number
  signal?: { throwIfAborted(): void }
  onProgress?(progress: { time: number, target: number, steps: number, done: boolean }): void
}

export type Snapshot<S, Signals, D = unknown> = Moment<S, D> & { signals: Signals }
export interface World<S, Signals, D = unknown> {
  readonly seed: string
  at(time?: number): Snapshot<S, Signals, D>
  /** Event starts in [from, to), ordered by time. */
  events(from: number, to: number): WorldEvent<D>[]
}

export interface Timeline<S, Signals, D = unknown> extends World<S, Signals, D> {
  readonly epoch: number
  readonly persistence: 'off' | 'memory' | 'indexeddb'
  atAsync(time?: number, options?: ReplayOptions): Promise<Snapshot<S, Signals, D>>
  eventsAsync(from: number, to: number, options?: ReplayOptions): Promise<WorldEvent<D>[]>
  save(): Checkpoint
  restore(checkpoint: unknown): boolean
  flush(): Promise<boolean>
}

export function createWorld<S extends object = {}, Signals extends object = {}, D = unknown>(
  options: WorldOptions<S, Signals, D>
): Timeline<S, Signals, D>

export type OpenWorldOptions<S, Signals, D = unknown> =
  Omit<WorldOptions<S, Signals, D>, 'epoch' | 'checkpoints'> &
  { checkpoints: CheckpointOptions } &
  ({ epoch: number, backstory?: never } | { epoch?: never, backstory?: number })

export function openWorld<S extends object = {}, Signals extends object = {}, D = unknown>(
  options: OpenWorldOptions<S, Signals, D>
): Promise<Timeline<S, Signals, D>>

/** Structured-clone data, not a JSON world checkpoint. */
export interface HistoryCheckpoint<S, R> {
  readonly identity: string
  readonly day: number
  readonly first: number
  readonly state: S
  readonly records: R[]
}
export interface HistoryOptions<S extends object, R> {
  key: string
  seed: string
  revision: string
  start?: number
  keep?: number
  maxSteps?: number
  initial(): S
  step(state: S, day: number): R
  /** Validate saved data and reinstate any prototype lost during cloning. */
  hydrate?(state: S, day: number, records: R[]): S
}
export interface DayHistory<S, R> {
  readonly state: Readonly<S>
  readonly day: number | null
  readonly size: number
  at(day: number): Readonly<R>
  save(): HistoryCheckpoint<S, R>
  restore(point: unknown): boolean
  load(through?: number): Promise<boolean>
  flush(): Promise<boolean>
}
export function createHistory<S extends object, R>(options: HistoryOptions<S, R>): DayHistory<S, R>
