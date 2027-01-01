import { useEffect, useMemo, useState } from 'react';
import type { UpOrDownPublicPlayer } from 'shared';
import { flyAnchor } from '../../../components/game-kit';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../components/ui';
import { uodAnchor } from '../labels';
import { UpOrDownColumns } from './UpOrDownColumns';

type Props = {
  players: UpOrDownPublicPlayer[];
  myId: string;
  currentPlayerId: string;
  canPlace: boolean;
  pendingCard: number | null;
  legalColumnIndices: number[];
  canStartNew: boolean;
  mustDiscard: boolean;
  dndEnabled: boolean;
  onPlace: (columnIndex: number) => void;
  onStart: () => void;
  onDiscardColumn: (columnIndex: number) => void;
};

function preferredTab(
  players: UpOrDownPublicPlayer[],
  myId: string,
  currentPlayerId: string,
  canPlace: boolean,
): string {
  if (canPlace) return myId;
  if (players.some((player) => player.id === currentPlayerId)) return currentPlayerId;
  return players.find((player) => player.id === myId)?.id ?? players[0]?.id ?? '';
}

export function UpOrDownPlayerTabs({
  players,
  myId,
  currentPlayerId,
  canPlace,
  pendingCard,
  legalColumnIndices,
  canStartNew,
  mustDiscard,
  dndEnabled,
  onPlace,
  onStart,
  onDiscardColumn,
}: Props) {
  const orderedPlayers = useMemo(
    () => [
      ...players.filter((player) => player.id === myId),
      ...players.filter((player) => player.id !== myId),
    ],
    [myId, players],
  );
  const playerKey = orderedPlayers.map((player) => player.id).join(',');
  const [tab, setTab] = useState(() =>
    preferredTab(orderedPlayers, myId, currentPlayerId, canPlace),
  );

  useEffect(() => {
    const ids = playerKey ? playerKey.split(',') : [];
    if (ids.includes(tab)) return;
    setTab(preferredTab(orderedPlayers, myId, currentPlayerId, canPlace));
  }, [canPlace, currentPlayerId, myId, orderedPlayers, playerKey, tab]);

  useEffect(() => {
    if (canPlace) {
      setTab(myId);
      return;
    }
    const ids = playerKey ? playerKey.split(',') : [];
    if (ids.includes(currentPlayerId)) setTab(currentPlayerId);
  }, [canPlace, currentPlayerId, myId, playerKey]);

  if (orderedPlayers.length === 0 || !tab) return null;

  return (
    <section className="uod-player-tabs" aria-label="คอลัมน์ของผู้เล่น">
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList aria-label="เลือกผู้เล่น" className="ui-tabs-list--scroll">
          {orderedPlayers.map((player) => {
            const mine = player.id === myId;
            const current = player.id === currentPlayerId;
            return (
              <TabsTrigger key={player.id} value={player.id}>
                {mine ? `${player.name} · คุณ` : player.name}
                {current ? (mine ? ' · ตาคุณ' : ' · ตาเขา') : ''}
              </TabsTrigger>
            );
          })}
        </TabsList>
        {orderedPlayers.map((player) => {
          const mine = player.id === myId;
          return (
            <TabsContent key={player.id} value={player.id} forceMount>
              <div
                className={mine ? 'uod-me' : 'uod-opp'}
                data-uod-columns={player.id}
                data-uod-my-columns={mine ? 'true' : undefined}
                {...flyAnchor(uodAnchor.tableau(player.id))}
              >
                <div className="uod-opp-head">
                  <span className="uod-opp-head__name">{mine ? 'คอลัมน์ของคุณ' : player.name}</span>
                  <span className="uod-opp-head__meta">
                    ≈ {player.projectedScore} แต้ม · ทิ้ง {player.discardCount}
                  </span>
                </div>
                <UpOrDownColumns
                  columns={player.columns}
                  discardCount={player.discardCount}
                  pendingCard={mine && canPlace ? pendingCard : null}
                  legalColumnIndices={mine && canPlace ? legalColumnIndices : []}
                  canStartNew={mine && canPlace && canStartNew}
                  mustDiscard={mine && canPlace && mustDiscard}
                  interactive={mine && canPlace}
                  dndEnabled={mine && dndEnabled}
                  onPlace={mine ? onPlace : () => {}}
                  onStart={mine ? onStart : () => {}}
                  onDiscardColumn={mine ? onDiscardColumn : () => {}}
                />
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
    </section>
  );
}
