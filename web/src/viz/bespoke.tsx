import { StartTape as ReplayStartTape, OrderOfPlay as ReplayOrderOfPlay, Playhead as ReplayPlayhead, SecondTake as ReplaySecondTake, Divergence as ReplayDivergence, CarryRun as ReplayCarryRun, PaintWell as ReplayPaintWell, ShareBoard as ReplayShareBoard, JudgeFinish as ReplayJudgeFinish, FindRoute as ReplayFindRoute, ProvePuzzle as ReplayProvePuzzle, RaceBest as ReplayRaceBest } from './ReplayLabs';
import { ReplyLab } from './ReplyLab';
import { Redraw } from './Redraw';
import {
  ModeList,
  EventPath,
  GhostStroke,
  SwapInput,
  OptionRecovery,
  ResourceFrames,
  ArcadeRoute,
} from './ArcadeLabs';
import { SamplePoint, ProgramPair, UniformLight, PackWaves, FilterWaves, Resurface } from './WaterLabs';
import { ChatRoute, CreditPool, WhoSees, ReactionDesk, ReceiptLab } from './ClubLabs';
import { ByteSignature, DoubleClaim, EloShift, DuelOffer, SearchBand } from './LeagueLabs';
import { SeatTicket, LostKey, RetryClock, WireFilm } from './RecoveryLabs';
import { RoomMap, SendWindow, PoseGuess, OneChime, GalleryDesk } from './LiveLabs';
import { LineMatch, Consent, TickShare, AckWire, PackWire } from './AuthorityLabs';
import { Handshake, DispatchWire, RoundTrips, PacketWire } from './NetworkLabs';
import { SpinPockets, TripleTrace, CommitPlan, RematchResults } from './FieldLabs';
import { Footprints, FutureTurns, BoxGrade, BoxSearch } from './ForecastLabs';
import { Aim, Ties, Scorecard } from './RoyaleLabs';
import { Message, Dispatch, Lanes } from './WorkerLabs';
import { Coach, Rhythm, Handoff, DuelClock } from './DuelLabs';
import { Quarter, Shelf, Crescendo, Release } from './ZoneLabs';
import { Power, Packets, Settle, Crossfire } from './BattleLabs';
import { Races, Splits, Floor, Tide } from './RaceLabs';
import { Roof, Adaptive, Skyline, Chooser, Contest } from './RivalLabs';
import { Residue, Spend, Speed, Dig } from './StyleLabs';
import { Proof, CachePaths } from './ProofLab';
import { Area, Memo, Opening, Specialist } from './PerfectLabs';
import { Evidence, Arrivals, Offers, Master, Overhang } from './ArenaLabs';
import { Motif, Envelope } from './SoundLabs';
import { Act, Mix } from './FoleyLabs';
import { Pressure, Arc, Probe, Glint, Sky } from './SurfaceLabs';
import { Print, Latency, Lift, Impact } from './MotionLabs';
import {
  Address,
  Boundary,
  Proposal,
  Circuit,
  Claims,
  Phase,
  Tape,
  Seal,
  Codec,
  Witness,
  Cabinet,
} from './VaultLabs';
import { Profile, Scratch, Trade, Frontier, Branch, Beam, Streams, Verdict } from './BotLabs';
import { Rise, Shatter, Cues } from './FeelLabs';
import { Tunnel, Beat, Entry, Store } from './TransitionLabs';
import { Prices, Wedge, Mini, Curve, Gate } from './ScoringLabs';
import { Shuffle, Pocket, Ghost, Timing, Instant } from './TimingLabs';
import { Coordinates, Rotation, Collision, Pack, Triple } from './SpatialLabs';
import { ChainLab, TrialsLab, RewindLab } from './StrategyLabs';
import { RowLab, KickLab, LockLab, CornerLab } from './FirstLabs';
import type { ComponentType } from 'react';
import { AccumulatorViz } from './AccumulatorViz';

/** Hand-built visuals referenced from lessons as ```viz <name>```. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const BESPOKE: Record<string, ComponentType<{ spec: any }>> = {
  'replay-start-the-tape': ReplayStartTape,
  'replay-one-frame': ReplayOrderOfPlay,
  'replay-playhead': ReplayPlayhead,
  'replay-second-take': ReplaySecondTake,
  'replay-first-change': ReplayDivergence,
  'replay-carry-a-run': ReplayCarryRun,
  'replay-paint-the-well': ReplayPaintWell,
  'replay-share-a-board': ReplayShareBoard,
  'replay-judge-the-finish': ReplayJudgeFinish,
  'replay-find-a-route': ReplayFindRoute,
  'replay-prove-the-puzzle': ReplayProvePuzzle,
  'replay-race-your-best': ReplayRaceBest,
  'redraw': Redraw,
  'mode-list': ModeList,
  'event-path': EventPath,
  'ghost-stroke': GhostStroke,
  'swap-input': SwapInput,
  'option-recovery': OptionRecovery,
  'resource-frames': ResourceFrames,
  'arcade-route': ArcadeRoute,
  'sample-point': SamplePoint,
  'program-pair': ProgramPair,
  'uniform-light': UniformLight,
  'pack-waves': PackWaves,
  'filter-waves': FilterWaves,
  resurface: Resurface,
  chains: ChainLab,
  trials: TrialsLab,
  rewind: RewindLab,
  rows: RowLab,
  corners: CornerLab,
  kicks: KickLab,
  lock: LockLab,
  coordinates: Coordinates,
  rotate: Rotation,
  collision: Collision,
  pack: Pack,
  triple: Triple,
  shuffle: Shuffle,
  pocket: Pocket,
  ghost: Ghost,
  repeat: Timing,
  instant: Instant,
  prices: Prices,
  wedge: Wedge,
  mini: Mini,
  curve: Curve,
  gate: Gate,
  tunnel: Tunnel,
  beat: Beat,
  entry: Entry,
  store: Store,
  rise: Rise,
  shatter: Shatter,
  cues: Cues,
  profile: Profile,
  scratch: Scratch,
  trade: Trade,
  frontier: Frontier,
  branch: Branch,
  beam: Beam,
  replies: ReplyLab,
  streams: Streams,
  verdict: Verdict,
  address: Address,
  boundary: Boundary,
  proposal: Proposal,
  circuit: Circuit,
  claims: Claims,
  phase: Phase,
  tape: Tape,
  seal: Seal,
  codec: Codec,
  witness: Witness,
  cabinet: Cabinet,
  photo: Print,
  latency: Latency,
  lift: Lift,
  impact: Impact,
  pressure: Pressure,
  arc: Arc,
  probe: Probe,
  glint: Glint,
  sky: Sky,
  motif: Motif,
  envelope: Envelope,
  act: Act,
  mix: Mix,
  evidence: Evidence,
  arrivals: Arrivals,
  offers: Offers,
  master: Master,
  overhang: Overhang,
  area: Area,
  proof: Proof,
  cachePaths: CachePaths,
  memo: Memo,
  opening: Opening,
  specialist: Specialist,
  residue: Residue,
  spend: Spend,
  speed: Speed,
  dig: Dig,
  roof: Roof,
  adaptive: Adaptive,
  skyline: Skyline,
  chooser: Chooser,
  contest: Contest,
  races: Races,
  splits: Splits,
  floor: Floor,
  tide: Tide,
  power: Power,
  packets: Packets,
  settle: Settle,
  crossfire: Crossfire,
  quarter: Quarter,
  shelf: Shelf,
  crescendo: Crescendo,
  release: Release,
  coach: Coach,
  rhythm: Rhythm,
  handoff: Handoff,
  duelClock: DuelClock,
  message: Message,
  dispatch: Dispatch,
  lanes: Lanes,
  aim: Aim,
  ties: Ties,
  scorecard: Scorecard,
  footprints: Footprints,
  futureTurns: FutureTurns,
  boxGrade: BoxGrade,
  boxSearch: BoxSearch,
  spinPockets: SpinPockets,
  tripleTrace: TripleTrace,
  commitPlan: CommitPlan,
  rematchResults: RematchResults,
  handshake: Handshake,
  dispatchWire: DispatchWire,
  rttWire: RoundTrips,
  packetWire: PacketWire,
  lineMatch: LineMatch,
  roomConsent: Consent,
  tickShare: TickShare,
  ackWire: AckWire,
  packWire: PackWire,
  roomMap: RoomMap,
  sendWindow: SendWindow,
  poseGuess: PoseGuess,
  oneChime: OneChime,
  galleryDesk: GalleryDesk,
  seatTicket: SeatTicket,
  keyLost: LostKey,
  retryClock: RetryClock,
  wireFilm: WireFilm,
  byteSignature: ByteSignature,
  doubleClaim: DoubleClaim,
  eloShift: EloShift,
  duelOffer: DuelOffer,
  searchBand: SearchBand,
  chatRoute: ChatRoute,
  creditPool: CreditPool,
  whoSees: WhoSees,
  reactionDesk: ReactionDesk,
  receiptLab: ReceiptLab,
  accumulator: AccumulatorViz,
};
