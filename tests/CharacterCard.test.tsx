import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { CharacterCard } from '../src/components/CharacterCard';
import { Character } from '../src/types';

const baseCharacter: Character = {
  name: 'Arden',
  class: 'Light gladiator',
  level: 3,
  gold: 170,
  attack: 0,
  defense: 2,
  fullLife: 8,
  currentLife: 8,
  equipment: ['Dagger -1'],
  spells: [],
  notes: '',
  id: 'arden',
  key: 'characters-test',
};

const renderCard = (overrides: Partial<Character> = {}) => {
  const setCharacter = jest.fn();
  render(
    <CharacterCard
      character={{ ...baseCharacter, ...overrides }}
      setCharacter={setCharacter}
      onImport={jest.fn()}
      setActiveCharacterId={jest.fn()}
    />,
  );
  const latest = (): Character => setCharacter.mock.calls[setCharacter.mock.calls.length - 1][0];
  return { setCharacter, latest };
};

const openEditor = () => fireEvent.click(screen.getByText('Edit'));

describe('CharacterCard', () => {
  it('heals by one even when life was saved as a string', () => {
    // Older saves store numbers as strings; "3" + 1 used to become "31".
    const { latest } = renderCard({
      currentLife: '3' as unknown as number,
      fullLife: '8' as unknown as number,
    });
    fireEvent.click(screen.getByLabelText('Heal 1'));
    expect(latest().currentLife).toBe(4);
  });

  it('steps numeric stats with the − / + buttons', () => {
    const { latest } = renderCard();
    openEditor();
    fireEvent.click(screen.getByLabelText('Increase Level'));
    expect(latest().level).toBe(4);
    fireEvent.click(screen.getByLabelText('Decrease Attack'));
    expect(latest().attack).toBe(-1);
  });

  it('accepts typed numbers in a stepper', () => {
    const { latest } = renderCard();
    openEditor();
    fireEvent.change(screen.getByLabelText('Defense'), { target: { value: '5' } });
    expect(latest().defense).toBe(5);
  });

  it('keeps a fully-healed hero at full life when max life goes up', () => {
    const { latest } = renderCard();
    openEditor();
    fireEvent.click(screen.getByLabelText('Increase Max life'));
    expect(latest().fullLife).toBe(9);
    expect(latest().currentLife).toBe(9);
  });

  it('caps current life when max life goes down', () => {
    const { latest } = renderCard({ currentLife: 8, fullLife: 8 });
    openEditor();
    fireEvent.change(screen.getByLabelText('Max life'), { target: { value: '5' } });
    expect(latest().currentLife).toBe(5);
  });

  it('gains and spends gold by an amount, never going below zero', () => {
    const { latest } = renderCard();
    openEditor();
    const amount = screen.getByLabelText('Gold amount to gain or spend');
    fireEvent.change(amount, { target: { value: '25' } });
    fireEvent.click(screen.getByText('Gain'));
    expect(latest().gold).toBe(195);
    fireEvent.change(amount, { target: { value: '500' } });
    fireEvent.click(screen.getByText('Spend'));
    expect(latest().gold).toBe(0);
  });

  it('adds equipment on Enter and clears the field', () => {
    const { latest } = renderCard();
    openEditor();
    const input = screen.getByLabelText('New equipment');
    fireEvent.change(input, { target: { value: 'Lantern' } });
    fireEvent.submit(input);
    expect(latest().equipment).toEqual(['Dagger -1', 'Lantern']);
    expect(input).toHaveValue('');
  });

  it('adds a spell with its slot count', () => {
    const { latest } = renderCard();
    openEditor();
    const input = screen.getByLabelText('New spell name');
    fireEvent.change(input, { target: { value: 'Fireball' } });
    fireEvent.click(screen.getByLabelText('Increase New spell slots'));
    fireEvent.submit(input);
    expect(latest().spells).toEqual([{ name: 'Fireball', slots: 2, checkedSlots: [true, true] }]);
  });

  it('closes the editor with Done or Esc', () => {
    renderCard();
    openEditor();
    fireEvent.click(screen.getAllByText('Done')[0]);
    expect(screen.getByText('Edit')).toBeInTheDocument();

    openEditor();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByText('Edit')).toBeInTheDocument();
  });

  it('returns focus to Edit when the editor is closed with Esc', () => {
    renderCard();
    openEditor();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByText('Edit').closest('button')).toHaveFocus();
  });

  it('does not move focus to Edit after a tap on Done', () => {
    renderCard();
    openEditor();
    // A tap/click reports detail >= 1; keyboard activation reports 0.
    fireEvent.click(screen.getAllByText('Done')[0], { detail: 1 });
    expect(screen.getByText('Edit').closest('button')).not.toHaveFocus();
  });
});
