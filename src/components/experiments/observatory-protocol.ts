export type Selection = {min: number; max: number; layers: [boolean, boolean]};
export type Counts = [number, number];
export type Environment = {
  width: number; height: number; dpr: number;
  visible: boolean; hidden: boolean; light: boolean; reduced: boolean;
};

export type SkyPick = {layer:number; redshift:number; x:number; y:number};
export type EngineCallbacks = {
  picked: (value:SkyPick|null) => void;
  counts: (value: Counts) => void;
  running: (value: boolean) => void;
  size: (width: number, height: number) => void;
  scale: (cssPixelsPerMpc: number) => void;
  failed: () => void;
};

export type EngineCommand =
  | {kind: 'configure'; environment: Environment}
  | {kind:'pick'; x:number; y:number; nearest:boolean}
  | {kind: 'rotate'; dx: number; dy: number; smooth: boolean}
  | {kind: 'zoom'; factor: number; smooth: boolean}
  | {kind: 'reset'}
  | {kind: 'interrupt'}
  | {kind: 'select'; selection: Selection}
  | {kind: 'play'; value: boolean}
  | {kind: 'export'; id: number};

export type EngineRequest = {kind: 'init'; canvas: OffscreenCanvas; environment: Environment} | EngineCommand;
export type EngineResponse =
  | {kind:'picked';value:SkyPick|null}
  | {kind: 'booted'}
  | {kind: 'ready'}
  | {kind: 'counts'; value: Counts}
  | {kind: 'scale'; value: number}
  | {kind: 'running'; value: boolean}
  | {kind: 'size'; width: number; height: number}
  | {kind: 'blob'; id: number; blob: Blob | null}
  | {kind: 'failed'};
