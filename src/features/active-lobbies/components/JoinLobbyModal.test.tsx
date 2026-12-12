import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ActiveLobby } from '../model/activeLobbyTypes';
import { JoinLobbyModal } from './JoinLobbyModal';

const privateLobby: ActiveLobby = {
  lobbyCode: 'ABCD2345',
  cubeName: 'Test Cube',
  creatorName: 'Host',
  draftType: 'classic',
  playerCount: 2,
  minPlayers: 2,
  maxPlayers: 8,
  vacantSlots: 6,
  createdAt: '2026-01-01T00:00:00.000Z',
  visibility: 'private',
};

describe('JoinLobbyModal', () => {
  it('keeps focus in the display-name field while the user types', () => {
    render(
      <JoinLobbyModal
        lobby={privateLobby}
        onClose={vi.fn()}
        onJoin={vi.fn()}
      />
    );

    const nameInput = screen.getByLabelText('Display Name');

    expect(nameInput).toHaveFocus();
    fireEvent.change(nameInput, { target: { value: 'A' } });
    expect(nameInput).toHaveFocus();
    fireEvent.change(nameInput, { target: { value: 'Al' } });
    expect(nameInput).toHaveFocus();
    fireEvent.change(nameInput, { target: { value: 'Alice' } });
    expect(nameInput).toHaveFocus();
    expect(nameInput).toHaveValue('Alice');
  });
});
