import type { ComponentType } from 'react';
import { AvalonLobbyOptions } from './avalon/AvalonLobbyOptions';
import { DefaultLobbyOptions } from './common/DefaultLobbyOptions';
import { ExplodingKittensLobbyOptions } from './exploding-kittens/ExplodingKittensLobbyOptions';
import { InsiderLobbyOptions } from './insider/InsiderLobbyOptions';
import { PowsLobbyOptions } from './panic-on-wall-street/PowsLobbyOptions';
import { SheriffLobbyOptions } from './sheriff/SheriffLobbyOptions';
import { WttdLobbyOptions } from './welcome-to-the-dungeon/WttdLobbyOptions';
import { SimiloLobbyOptions } from './similo/SimiloLobbyOptions';
import { FugitiveLobbyOptions } from './fugitive/FugitiveLobbyOptions';
import { LoveLetterLobbyOptions } from './love-letter/LoveLetterLobbyOptions';
import { SpyfallLobbyOptions } from './spyfall/SpyfallLobbyOptions';
import { SushiGoLobbyOptions } from './sushi-go/SushiGoLobbyOptions';
import { Salem1692LobbyOptions } from './salem-1692/Salem1692LobbyOptions';
import { UndercoverLobbyOptions } from './undercover/UndercoverLobbyOptions';
import { CsFilesLobbyOptions } from './cs-files/CsFilesLobbyOptions';
import { SkyTeamLobbyOptions } from './sky-team/SkyTeamLobbyOptions';
import { MarrakechLobbyOptions } from './marrakech/MarrakechLobbyOptions';
import { SpicyLobbyOptions } from './spicy/SpicyLobbyOptions';
import { TicketToRideLobbyOptions } from './ticket-to-ride/TicketToRideLobbyOptions';
import { CodenamesLobbyOptions } from './codenames/CodenamesLobbyOptions';
import { WavelengthLobbyOptions } from './wavelength/WavelengthLobbyOptions';
import { LostCitiesLobbyOptions } from './lost-cities/LostCitiesLobbyOptions';
import { KingdominoLobbyOptions } from './kingdomino/KingdominoLobbyOptions';
import { UpOrDownLobbyOptions } from './up-or-down/UpOrDownLobbyOptions';
import { SaboteurLobbyOptions } from './saboteur/SaboteurLobbyOptions';
import { ThirteenCluesLobbyOptions } from './13-clues/ThirteenCluesLobbyOptions';
import { SeaSaltAndPaperLobbyOptions } from './sea-salt-and-paper/SeaSaltAndPaperLobbyOptions';
import { GoodCrittersLobbyOptions } from './goodcritters/GoodCrittersLobbyOptions';
import { SixNimmtLobbyOptions } from './6-nimmt/SixNimmtLobbyOptions';
import { SolstisLobbyOptions } from './solstis/SolstisLobbyOptions';
import { DixitLobbyOptions } from './dixit/DixitLobbyOptions';
import { CoupLobbyOptions } from './coup/CoupLobbyOptions';
import { Nmbr9LobbyOptions } from './nmbr-9/Nmbr9LobbyOptions';
import { SecretHitlerLobbyOptions } from './secret-hitler/SecretHitlerLobbyOptions';
import { CryptLobbyOptions } from './crypt/CryptLobbyOptions';
import type { LobbyOptionsProps } from './types';

const lobbyOptionsRegistry: Record<string, ComponentType<LobbyOptionsProps> | undefined> = {
  avalon: AvalonLobbyOptions,
  'exploding-kittens': ExplodingKittensLobbyOptions,
  insider: InsiderLobbyOptions,
  'sheriff-of-nottingham': SheriffLobbyOptions,
  'panic-on-wall-street': PowsLobbyOptions,
  'welcome-to-the-dungeon': WttdLobbyOptions,
  similo: SimiloLobbyOptions,
  fugitive: FugitiveLobbyOptions,
  'love-letter': LoveLetterLobbyOptions,
  spyfall: SpyfallLobbyOptions,
  'sushi-go': SushiGoLobbyOptions,
  'salem-1692': Salem1692LobbyOptions,
  undercover: UndercoverLobbyOptions,
  'cs-files': CsFilesLobbyOptions,
  'sky-team': SkyTeamLobbyOptions,
  marrakech: MarrakechLobbyOptions,
  spicy: SpicyLobbyOptions,
  'ticket-to-ride': TicketToRideLobbyOptions,
  codenames: CodenamesLobbyOptions,
  wavelength: WavelengthLobbyOptions,
  'lost-cities': LostCitiesLobbyOptions,
  kingdomino: KingdominoLobbyOptions,
  'up-or-down': UpOrDownLobbyOptions,
  saboteur: SaboteurLobbyOptions,
  '13-clues': ThirteenCluesLobbyOptions,
  'sea-salt-and-paper': SeaSaltAndPaperLobbyOptions,
  goodcritters: GoodCrittersLobbyOptions,
  '6-nimmt': SixNimmtLobbyOptions,
  solstis: SolstisLobbyOptions,
  dixit: DixitLobbyOptions,
  coup: CoupLobbyOptions,
  'nmbr-9': Nmbr9LobbyOptions,
  'secret-hitler': SecretHitlerLobbyOptions,
  crypt: CryptLobbyOptions,
};

export function getLobbyOptionsComponent(gameId: string): ComponentType<LobbyOptionsProps> {
  return lobbyOptionsRegistry[gameId] ?? DefaultLobbyOptions;
}
