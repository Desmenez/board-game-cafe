import type { ReactNode } from 'react';
import type {
  AbracaPlayerView,
  AvalonPlayerView,
  CamelUpPlayerView,
  CodenamesPlayerView,
  CupTheCrabPlayerView,
  ExplodingKittensPlayerView,
  Flip7PlayerView,
  FugitivePlayerView,
  HuesAndCuesPlayerView,
  InsiderPlayerView,
  LoveLetterPlayerView,
  NameItPlayerView,
  OnuwPlayerView,
  PowsPlayerView,
  Salem1692PlayerView,
  SheriffPlayerView,
  SimiloPlayerView,
  SplendorPlayerView,
  SpyfallPlayerView,
  SushiGoPlayerView,
  TtrPlayerView,
  UndercoverPlayerView,
  WttdPlayerView,
  CsFilesPlayerView,
  SkyTeamPlayerView,
  MarrakechPlayerView,
  SkullPlayerView,
  SpicyPlayerView,
  ModernArtPlayerView,
  SurviveTheIslandPlayerView,
  HeyThatsMyFishPlayerView,
  WavelengthPlayerView,
  Connect4PlayerView,
  QuoridorPlayerView,
  SwdPlayerView,
  SpotsPlayerView,
  CantStopPlayerView,
  LostCitiesPlayerView,
  TtdPlayerView,
  KingdominoPlayerView,
  UpOrDownPlayerView,
  SaboteurPlayerView,
  ThirteenCluesPlayerView,
  SeaSaltAndPaperPlayerView,
  CarcassonnePlayerView,
  GoodCrittersPlayerView,
  SixNimmtPlayerView,
  CastleComboPlayerView,
  DiggingForDinosPlayerView,
  SolstisPlayerView,
  SplendorDuelPlayerView,
  BreakTheCodePlayerView,
  DixitPlayerView,
  CoupPlayerView,
  Nmbr9PlayerView,
  SecretHitlerPlayerView,
  CryptPlayerView,
} from 'shared';
import { AbracawhatGame } from './abracawhat/AbracawhatGame';
import { BreakTheCodeGame } from './break-the-code/BreakTheCodeGame';
import { CryptGame } from './crypt/CryptGame';
import { DixitGame } from './dixit/DixitGame';
import { CoupGame } from './coup/CoupGame';
import { Nmbr9Game } from './nmbr-9/Nmbr9Game';
import { SecretHitlerGame } from './secret-hitler/SecretHitlerGame';
import { CarcassonneGame } from './carcassonne/CarcassonneGame';
import { CastleComboGame } from './castle-combo/CastleComboGame';
import { DiggingForDinosGame } from './digging-for-dinos/DiggingForDinosGame';
import { SplendorDuelGame } from './splendor-duel/SplendorDuelGame';

import { GoodCrittersGame } from './goodcritters/GoodCrittersGame';
import { SolstisGame } from './solstis/SolstisGame';
import { SevenWondersDuelGame } from './7-wonders-duel/SevenWondersDuelGame';
import { SpotsGame } from './spots/SpotsGame';
import { CantStopGame } from './cant-stop/CantStopGame';
import { LostCitiesGame } from './lost-cities/LostCitiesGame';
import { ThroughTheDesertGame } from './through-the-desert/ThroughTheDesertGame';
import { KingdominoGame } from './kingdomino/KingdominoGame';
import { UpOrDownGame } from './up-or-down/UpOrDownGame';
import { SaboteurGame } from './saboteur/SaboteurGame';
import { ThirteenCluesGame } from './13-clues/ThirteenCluesGame';
import { SeaSaltAndPaperGame } from './sea-salt-and-paper/SeaSaltAndPaperGame';
import { SixNimmtGame } from './6-nimmt/SixNimmtGame';
import { AvalonGame } from './avalon/AvalonGame';
import { CamelUpGame } from './camel-up/CamelUpGame';
import { CodenamesGame } from './codenames/CodenamesGame';
import { CupTheCrabGame } from './cup-the-crab/CupTheCrabGame';
import { CsFilesGame } from './cs-files/CsFilesGame';
import { ExplodingKittensGame } from './exploding-kittens';
import { Flip7Game } from './flip7/Flip7Game';
import { FugitiveGame } from './fugitive/FugitiveGame';
import { HuesAndCuesGame } from './hues-and-cues/HuesAndCuesGame';
import { InsiderGame } from './insider/InsiderGame';
import { LoveLetterGame } from './love-letter/LoveLetterGame';
import { MarrakechGame } from './marrakech/MarrakechGame';
import { NameItGame } from './name-it/NameItGame';
import { OneNightUltimateWerewolfGame } from './one-night-werewolf/OneNightUltimateWerewolfGame';
import { PanicOnWallStreetGame } from './panic-on-wall-street/PanicOnWallStreetGame';
import { Salem1692Game } from './salem-1692/Salem1692Game';
import { SheriffGame } from './sheriff-of-nottingham/SheriffGame';
import { SimiloGame } from './similo/SimiloGame';
import { SkyTeamGame } from './sky-team/SkyTeamGame';
import { SkullGame } from './skull/SkullGame';
import { SpicyGame } from './spicy/SpicyGame';
import { ModernArtGame } from './modern-art/ModernArtGame';
import { SplendorGame } from './splendor/SplendorGame';
import { SpyfallGame } from './spyfall/SpyfallGame';
import { SushiGoGame } from './sushi-go/SushiGoGame';
import { TicketToRideGame } from './ticket-to-ride/TicketToRideGame';
import { UndercoverGame } from './undercover/UndercoverGame';
import { WelcomeToTheDungeonGame } from './welcome-to-the-dungeon/WelcomeToTheDungeonGame';
import { SurviveTheIslandGame } from './survive-the-island/SurviveTheIslandGame';
import { HeyThatsMyFishGame } from './hey-thats-my-fish/HeyThatsMyFishGame';
import { WavelengthGame } from './wavelength/WavelengthGame';
import { Connect4Game } from './connect-4/Connect4Game';
import { QuoridorGame } from './quoridor/QuoridorGame';

/** Shared session props RoomPage passes into every play view. */
export type GamePlayContext = {
  gameState: unknown;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
  isHost: boolean;
  remoteError: string | null;
  onClearRemoteError: () => void;
};

type GamePlayEntry = (ctx: GamePlayContext) => ReactNode;

const base = (ctx: GamePlayContext) => ({
  myId: ctx.myId,
  sendAction: ctx.sendAction,
  onLeave: ctx.onLeave,
  onRestart: ctx.onRestart,
});

/**
 * Play-view registry (mirrors `game-lobby-options/registry`).
 * New games: add one entry here — do not extend RoomPage if/else.
 */
const gamePlayRegistry: Record<string, GamePlayEntry> = {
  avalon: (ctx) => (
    <AvalonGame {...base(ctx)} gameState={ctx.gameState as AvalonPlayerView} isHost={ctx.isHost} />
  ),
  'exploding-kittens': (ctx) => (
    <ExplodingKittensGame {...base(ctx)} gameState={ctx.gameState as ExplodingKittensPlayerView} />
  ),
  'sheriff-of-nottingham': (ctx) => (
    <SheriffGame {...base(ctx)} gameState={ctx.gameState as SheriffPlayerView} />
  ),
  splendor: (ctx) => (
    <SplendorGame {...base(ctx)} gameState={ctx.gameState as SplendorPlayerView} />
  ),
  'name-it': (ctx) => (
    <NameItGame
      {...base(ctx)}
      gameState={ctx.gameState as NameItPlayerView}
      remoteError={ctx.remoteError}
      onClearRemoteError={ctx.onClearRemoteError}
    />
  ),
  insider: (ctx) => <InsiderGame {...base(ctx)} gameState={ctx.gameState as InsiderPlayerView} />,
  'hues-and-cues': (ctx) => (
    <HuesAndCuesGame {...base(ctx)} gameState={ctx.gameState as HuesAndCuesPlayerView} />
  ),
  'welcome-to-the-dungeon': (ctx) => (
    <WelcomeToTheDungeonGame
      {...base(ctx)}
      gameState={ctx.gameState as WttdPlayerView}
      isHost={ctx.isHost}
    />
  ),
  'ticket-to-ride': (ctx) => (
    <TicketToRideGame {...base(ctx)} gameState={ctx.gameState as TtrPlayerView} />
  ),
  flip7: (ctx) => <Flip7Game {...base(ctx)} gameState={ctx.gameState as Flip7PlayerView} />,
  abracawhat: (ctx) => (
    <AbracawhatGame {...base(ctx)} gameState={ctx.gameState as AbracaPlayerView} />
  ),
  codenames: (ctx) => (
    <CodenamesGame {...base(ctx)} gameState={ctx.gameState as CodenamesPlayerView} />
  ),
  'one-night-ultimate-werewolf': (ctx) => (
    <OneNightUltimateWerewolfGame
      {...base(ctx)}
      gameState={ctx.gameState as OnuwPlayerView}
      isHost={ctx.isHost}
    />
  ),
  'panic-on-wall-street': (ctx) => (
    <PanicOnWallStreetGame
      {...base(ctx)}
      gameState={ctx.gameState as PowsPlayerView}
      isHost={ctx.isHost}
    />
  ),
  'cup-the-crab': (ctx) => (
    <CupTheCrabGame {...base(ctx)} gameState={ctx.gameState as CupTheCrabPlayerView} />
  ),
  'camel-up': (ctx) => (
    <CamelUpGame {...base(ctx)} gameState={ctx.gameState as CamelUpPlayerView} />
  ),
  similo: (ctx) => <SimiloGame {...base(ctx)} gameState={ctx.gameState as SimiloPlayerView} />,
  fugitive: (ctx) => (
    <FugitiveGame {...base(ctx)} gameState={ctx.gameState as FugitivePlayerView} />
  ),
  'love-letter': (ctx) => (
    <LoveLetterGame {...base(ctx)} gameState={ctx.gameState as LoveLetterPlayerView} />
  ),
  spyfall: (ctx) => <SpyfallGame {...base(ctx)} gameState={ctx.gameState as SpyfallPlayerView} />,
  'sushi-go': (ctx) => (
    <SushiGoGame {...base(ctx)} gameState={ctx.gameState as SushiGoPlayerView} />
  ),
  'salem-1692': (ctx) => (
    <Salem1692Game {...base(ctx)} gameState={ctx.gameState as Salem1692PlayerView} />
  ),
  undercover: (ctx) => (
    <UndercoverGame
      {...base(ctx)}
      gameState={ctx.gameState as UndercoverPlayerView}
      isHost={ctx.isHost}
    />
  ),
  'cs-files': (ctx) => (
    <CsFilesGame {...base(ctx)} gameState={ctx.gameState as CsFilesPlayerView} />
  ),
  'sky-team': (ctx) => (
    <SkyTeamGame {...base(ctx)} gameState={ctx.gameState as SkyTeamPlayerView} />
  ),
  marrakech: (ctx) => (
    <MarrakechGame {...base(ctx)} gameState={ctx.gameState as MarrakechPlayerView} />
  ),
  skull: (ctx) => <SkullGame {...base(ctx)} gameState={ctx.gameState as SkullPlayerView} />,
  spicy: (ctx) => <SpicyGame {...base(ctx)} gameState={ctx.gameState as SpicyPlayerView} />,
  'modern-art': (ctx) => (
    <ModernArtGame {...base(ctx)} gameState={ctx.gameState as ModernArtPlayerView} />
  ),
  'survive-the-island': (ctx) => (
    <SurviveTheIslandGame {...base(ctx)} gameState={ctx.gameState as SurviveTheIslandPlayerView} />
  ),
  'hey-thats-my-fish': (ctx) => (
    <HeyThatsMyFishGame {...base(ctx)} gameState={ctx.gameState as HeyThatsMyFishPlayerView} />
  ),
  wavelength: (ctx) => (
    <WavelengthGame {...base(ctx)} gameState={ctx.gameState as WavelengthPlayerView} />
  ),
  'connect-4': (ctx) => (
    <Connect4Game {...base(ctx)} gameState={ctx.gameState as Connect4PlayerView} />
  ),
  quoridor: (ctx) => (
    <QuoridorGame {...base(ctx)} gameState={ctx.gameState as QuoridorPlayerView} />
  ),
  '7-wonders-duel': (ctx) => (
    <SevenWondersDuelGame {...base(ctx)} gameState={ctx.gameState as SwdPlayerView} />
  ),
  spots: (ctx) => <SpotsGame {...base(ctx)} gameState={ctx.gameState as SpotsPlayerView} />,
  'cant-stop': (ctx) => (
    <CantStopGame {...base(ctx)} gameState={ctx.gameState as CantStopPlayerView} />
  ),
  'lost-cities': (ctx) => (
    <LostCitiesGame {...base(ctx)} gameState={ctx.gameState as LostCitiesPlayerView} />
  ),
  'through-the-desert': (ctx) => (
    <ThroughTheDesertGame {...base(ctx)} gameState={ctx.gameState as TtdPlayerView} />
  ),
  kingdomino: (ctx) => (
    <KingdominoGame {...base(ctx)} gameState={ctx.gameState as KingdominoPlayerView} />
  ),
  'up-or-down': (ctx) => (
    <UpOrDownGame {...base(ctx)} gameState={ctx.gameState as UpOrDownPlayerView} />
  ),
  saboteur: (ctx) => (
    <SaboteurGame {...base(ctx)} gameState={ctx.gameState as SaboteurPlayerView} />
  ),
  '13-clues': (ctx) => (
    <ThirteenCluesGame {...base(ctx)} gameState={ctx.gameState as ThirteenCluesPlayerView} />
  ),
  'sea-salt-and-paper': (ctx) => (
    <SeaSaltAndPaperGame {...base(ctx)} gameState={ctx.gameState as SeaSaltAndPaperPlayerView} />
  ),
  carcassonne: (ctx) => (
    <CarcassonneGame {...base(ctx)} gameState={ctx.gameState as CarcassonnePlayerView} />
  ),
  goodcritters: (ctx) => (
    <GoodCrittersGame {...base(ctx)} gameState={ctx.gameState as GoodCrittersPlayerView} />
  ),
  '6-nimmt': (ctx) => (
    <SixNimmtGame {...base(ctx)} gameState={ctx.gameState as SixNimmtPlayerView} />
  ),
  'castle-combo': (ctx) => (
    <CastleComboGame {...base(ctx)} gameState={ctx.gameState as CastleComboPlayerView} />
  ),
  'digging-for-dinos': (ctx) => (
    <DiggingForDinosGame {...base(ctx)} gameState={ctx.gameState as DiggingForDinosPlayerView} />
  ),
  solstis: (ctx) => <SolstisGame {...base(ctx)} gameState={ctx.gameState as SolstisPlayerView} />,
  'splendor-duel': (ctx) => (
    <SplendorDuelGame {...base(ctx)} gameState={ctx.gameState as SplendorDuelPlayerView} />
  ),
  'break-the-code': (ctx) => (
    <BreakTheCodeGame {...base(ctx)} gameState={ctx.gameState as BreakTheCodePlayerView} />
  ),
  dixit: (ctx) => <DixitGame {...base(ctx)} gameState={ctx.gameState as DixitPlayerView} />,
  coup: (ctx) => <CoupGame {...base(ctx)} gameState={ctx.gameState as CoupPlayerView} />,
  'nmbr-9': (ctx) => <Nmbr9Game {...base(ctx)} gameState={ctx.gameState as Nmbr9PlayerView} />,
  'secret-hitler': (ctx) => (
    <SecretHitlerGame {...base(ctx)} gameState={ctx.gameState as SecretHitlerPlayerView} />
  ),
  crypt: (ctx) => <CryptGame {...base(ctx)} gameState={ctx.gameState as CryptPlayerView} />,
};

export function renderActiveGame(gameId: string, ctx: GamePlayContext): ReactNode {
  return gamePlayRegistry[gameId]?.(ctx) ?? null;
}
