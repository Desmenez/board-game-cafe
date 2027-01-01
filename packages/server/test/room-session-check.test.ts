import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GameMeta, Player } from 'shared';
import { normalizePlayerAvatar } from 'shared';
import {
  createRoom,
  listResumableRoomCodes,
  markPlayerDisconnected,
  removeRoom,
} from '../src/room-manager.js';

const meta: GameMeta = {
  id: 'test-game',
  name: 'Test Game',
  description: '',
  minPlayers: 2,
  maxPlayers: 4,
  thumbnail: '',
};

function guest(id: string): Player {
  return { id, name: id, avatar: normalizePlayerAvatar(undefined, id), connected: true };
}

test('listResumableRoomCodes keeps only seats the server can still resume', () => {
  const room = createRoom('test-game', meta, guest('token-host'));
  assert(room);
  try {
    assert.deepEqual(
      listResumableRoomCodes([
        { code: room.code.toLowerCase(), playerToken: 'token-host' },
        { code: room.code, playerToken: 'token-of-nobody' },
        { code: 'GONE00', playerToken: 'token-host' },
      ]),
      [room.code],
    );

    // A seat that dropped stays resumable inside the reconnect window, not after it.
    assert(markPlayerDisconnected(room.code, 'token-host'));
    const session = [{ code: room.code, playerToken: 'token-host' }];
    assert.deepEqual(listResumableRoomCodes(session), [room.code]);
    const longAfter = Date.now() + 7 * 24 * 60 * 60 * 1000;
    assert.deepEqual(listResumableRoomCodes(session, longAfter), []);
  } finally {
    removeRoom(room.code);
  }
});
