import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GameMeta, Player } from 'shared';
import { normalizePlayerAvatar } from 'shared';
import { createRoom, joinRoom, listFriendRooms, removeRoom } from '../src/room-manager.js';

const meta: GameMeta = {
  id: 'test-game',
  name: 'Test Game',
  description: '',
  minPlayers: 2,
  maxPlayers: 2,
  thumbnail: '',
};

function accountPlayer(id: string, userId: string, name: string): Player {
  return { id, userId, name, avatar: normalizePlayerAvatar(undefined, id), connected: true };
}

test('listFriendRooms lists only joinable lobbies of accepted friends', () => {
  const friendRoom = createRoom('test-game', meta, accountPlayer('p-friend', 'u-friend', 'Friend'));
  const strangerRoom = createRoom('test-game', meta, accountPlayer('p-other', 'u-other', 'Other'));
  assert(friendRoom && strangerRoom);
  try {
    const friends = new Set(['u-friend']);
    const listed = listFriendRooms('u-me', friends);
    assert.deepEqual(
      listed.map((room) => room.code),
      [friendRoom.code],
    );
    assert.deepEqual(listed[0]?.friendNames, ['Friend']);
    assert.equal(listed[0]?.playerCount, 1);

    // No friends: nothing is exposed.
    assert.deepEqual(listFriendRooms('u-me', new Set()), []);

    // A full lobby is not joinable, so it is not listed.
    assert(joinRoom(friendRoom.code, accountPlayer('p-third', 'u-third', 'Third')));
    assert.deepEqual(listFriendRooms('u-me', friends), []);
  } finally {
    removeRoom(friendRoom.code);
    removeRoom(strangerRoom.code);
  }
});

test('listFriendRooms leaves out rooms the viewer already sits in and started games', () => {
  const room = createRoom('test-game', meta, accountPlayer('p-friend2', 'u-friend', 'Friend'));
  assert(room);
  try {
    const friends = new Set(['u-friend']);
    room.status = 'playing';
    assert.deepEqual(listFriendRooms('u-me', friends), []);
    room.status = 'waiting';
    assert(joinRoom(room.code, accountPlayer('p-me', 'u-me', 'Me')));
    assert.deepEqual(listFriendRooms('u-me', friends), []);
  } finally {
    removeRoom(room.code);
  }
});
