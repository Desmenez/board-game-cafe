import type { GameMeta } from 'shared';
import { CARCASSONNE_COVER_DATA_URL } from './games/carcassonne/art/carcassonneCoverDataUrl';
import { GOODCRITTERS_COVER_DATA_URL } from './games/goodcritters/art/goodCrittersCoverDataUrl';
import { BTC_COVER_DATA_URL } from './games/break-the-code/placeholders';
import { DVH_COVER_DATA_URL } from './games/dracula-vs-van-helsing/placeholders';
import { imageMap } from './imageMap';

/** Local cover overrides — falls back to `game.thumbnail` from API */
export const GAME_CATALOG_COVERS: Record<string, string> = {
  avalon: imageMap.avalon.cover,
  'exploding-kittens': imageMap.explodingKittens.cover,
  codenames: imageMap.codenames.cover,
  'sheriff-of-nottingham': imageMap.sheriffOfNottingham.cover,
  'name-it': imageMap.nameIt.cover,
  insider: imageMap.insider.cover,
  'hues-and-cues': imageMap.huesAndCues.cover,
  'welcome-to-the-dungeon': imageMap.welcomeToTheDungeon.cover,
  'one-night-ultimate-werewolf': imageMap.oneNightUltimateWerewolf.cover,
  'cs-files': imageMap.csFiles.cover,
  'ticket-to-ride': imageMap.ticketToRide.cover,
  flip7: imageMap.flip7.cover,
  abracawhat: imageMap.abracawhat.cover,
  'camel-up': imageMap.camelUp.cover,
  'cup-the-crab': imageMap.cupTheCrab.cover,
  fugitive: imageMap.fugitive.cover,
  splendor: imageMap.splendor.cover,
  'love-letter': imageMap.loveLetter.cover,
  spyfall: imageMap.spyfall.cover,
  'sushi-go': imageMap.sushiGo.cover,
  'salem-1692': imageMap.salem1692.cover,
  'sky-team': imageMap.skyTeam.cover,
  marrakech: imageMap.marrakech.cover,
  'lost-cities': imageMap.lostCities.cover,
  'through-the-desert': imageMap.throughTheDesert.cover,
  kingdomino: imageMap.kingdomino.cover,
  'up-or-down': imageMap.upOrDown.cover,
  saboteur: imageMap.saboteur.cover,
  '13-clues': imageMap.thirteenClues.cover,
  'sea-salt-and-paper': imageMap.seaSaltAndPaper.cover,
  /** Cloudinary cover; SVG data-URL only via `catalogCoverImgOnError`. */
  carcassonne: imageMap.carcassonne.cover || CARCASSONNE_COVER_DATA_URL,
  /** Cloudinary cover; SVG data-URL only via `catalogCoverImgOnError`. */
  goodcritters: imageMap.goodcritters.cover || GOODCRITTERS_COVER_DATA_URL,
  '6-nimmt': imageMap.sixNimmt.cover,
  'castle-combo': imageMap.castleCombo.cover,
  'digging-for-dinos': imageMap.diggingForDinos.cover,
  solstis: imageMap.solstis.cover,
  'splendor-duel': imageMap.splendorDuel.cover,
  'break-the-code': imageMap.breakTheCode.cover || BTC_COVER_DATA_URL,
  'dracula-vs-van-helsing': imageMap.draculaVsVanHelsing.cover || DVH_COVER_DATA_URL,
};

const COVER_FALLBACK_BY_ID: Record<string, string> = {
  carcassonne: CARCASSONNE_COVER_DATA_URL,
  goodcritters: GOODCRITTERS_COVER_DATA_URL,
  'break-the-code': BTC_COVER_DATA_URL,
  'dracula-vs-van-helsing': DVH_COVER_DATA_URL,
};

export function getCatalogThumb(game: GameMeta): string {
  return getGameCoverById(game.id) || game.thumbnail?.trim() || '';
}

/** Cover URL by game id — works without fetching the games catalog (e.g. invite toasts). */
export function getGameCoverById(gameId: string): string {
  const local = GAME_CATALOG_COVERS[gameId]?.trim();
  if (local) return local;
  return '';
}

/** Swap broken Cloudinary catalog covers to the inline SVG fallback when available. */
export function catalogCoverImgOnError(
  gameId: string,
  e: { currentTarget: HTMLImageElement },
): void {
  const fallback = COVER_FALLBACK_BY_ID[gameId];
  if (!fallback) return;
  const img = e.currentTarget;
  if (img.dataset.ccCoverFallback === '1') return;
  img.dataset.ccCoverFallback = '1';
  img.src = fallback;
}
