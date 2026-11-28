import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Check, Dice6, Pencil, Plus, X } from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import { NumberStepper } from './NumberStepper';
import { Character } from '../types';

interface CharacterCardProps {
  character: Character;
  setCharacter: (character: Character) => void;
  importedCharacters?: Character[];
  onImport: (key: string, id: string) => void;
  setActiveCharacterId: (id: string) => void;
}

type NumericField = 'level' | 'gold' | 'attack' | 'defense' | 'fullLife' | 'currentLife';

// Older saves store numbers as strings ("3"), which turns `life + 1` into "31".
const toNumber = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const labelClass = 'block text-sm dark:text-slate-400 font-medium text-gray-700 mb-1';
const textInputClass =
  'w-full min-w-0 h-10 px-2 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded';
// Edit and Done share one spot (top-right) and one look, so the toggle never moves.
const editToggleClass =
  'inline-flex items-center gap-2 shrink-0 bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition-colors';
const iconButtonClass =
  'inline-flex items-center justify-center w-10 h-10 shrink-0 rounded transition-colors';

export const CharacterCard: React.FC<CharacterCardProps> = ({
  character,
  setCharacter,
  importedCharacters = [],
  onImport,
  setActiveCharacterId,
}) => {
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [localCharacter, setLocalCharacter] = useState<Character>(character);
  const [selectedImportedCharacter, setSelectedImportedCharacter] = useState<string | null>(
    importedCharacters?.[0]?.id ?? null,
  );
  const [attackRoll, setAttackRoll] = useState<number | null>(null);
  const [defenseRoll, setDefenseRoll] = useState<number | null>(null);
  const [newSpell, setNewSpell] = useState<{ name: string; slots: number }>({ name: '', slots: 1 });
  const [newEquipment, setNewEquipment] = useState<string>('');
  const [goldAmount, setGoldAmount] = useState<string>('');
  const [isAttackRolling, setIsAttackRolling] = useState<boolean>(false);
  const [isDefenseRolling, setIsDefenseRolling] = useState<boolean>(false);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const notesRef = useRef<HTMLTextAreaElement>(null);
  const wasEditing = useRef<boolean>(false);
  const closedFromKeyboard = useRef<boolean>(false);
  const rollDuration = 300;

  // Every change is saved as it happens; "Done" only closes the editor.
  useEffect(() => {
    setCharacter(localCharacter);
  }, [localCharacter]);

  const num = (field: NumericField): number => toNumber(localCharacter[field]);

  const setNumber = (field: NumericField, value: number): void => {
    setLocalCharacter((prev) => ({ ...prev, [field]: value }));
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>): void => {
    const { name, value } = e.target;
    setLocalCharacter((prev) => ({ ...prev, [name]: value }));
  };

  // Raising max life keeps a fully-healed hero fully healed; lowering it caps current life.
  const setFullLife = (value: number): void => {
    setLocalCharacter((prev) => {
      const oldFull = toNumber(prev.fullLife);
      const current = toNumber(prev.currentLife);
      const currentLife = current === oldFull ? value : Math.min(current, value);
      return { ...prev, fullLife: value, currentLife };
    });
  };

  const adjustGold = (direction: 1 | -1): void => {
    const amount = parseInt(goldAmount, 10);
    if (!amount) return;
    setLocalCharacter((prev) => ({
      ...prev,
      gold: Math.max(0, toNumber(prev.gold) + direction * amount),
    }));
    setGoldAmount('');
  };

  const setSpellName = (index: number, name: string): void => {
    setLocalCharacter((prev) => ({
      ...prev,
      spells: prev.spells.map((spell, i) => (i === index ? { ...spell, name } : spell)),
    }));
  };

  // Changing the slot count keeps existing slot states and adds new slots as available.
  const setSpellSlots = (index: number, slots: number): void => {
    setLocalCharacter((prev) => ({
      ...prev,
      spells: prev.spells.map((spell, i) => {
        if (i !== index) return spell;
        const current = spell.checkedSlots;
        const checkedSlots =
          current.length >= slots
            ? current.slice(0, slots)
            : [...current, ...Array(slots - current.length).fill(true)];
        return { ...spell, slots, checkedSlots };
      }),
    }));
  };

  const addSpell = (e: React.FormEvent): void => {
    e.preventDefault();
    const name = newSpell.name.trim();
    if (!name) return;
    const slots = Math.max(0, newSpell.slots);
    setLocalCharacter((prev) => ({
      ...prev,
      spells: [...prev.spells, { name, slots, checkedSlots: Array(slots).fill(true) }],
    }));
    setNewSpell({ name: '', slots: 1 });
  };

  const deleteSpell = (indexToDelete: number): void => {
    setLocalCharacter((prev) => ({
      ...prev,
      spells: prev.spells.filter((_, i) => i !== indexToDelete),
    }));
  };

  const toggleSlotChecked = (spellIndex: number, slotIndex: number): void => {
    setLocalCharacter((prev) => {
      const spells = prev.spells.map((spell, index) => {
        if (index !== spellIndex) return spell;
        const checkedSlots = spell.checkedSlots.map((slot, i) => (i === slotIndex ? !slot : slot));
        return { ...spell, checkedSlots };
      });
      return { ...prev, spells };
    });
  };

  const addEquipment = (e: React.FormEvent): void => {
    e.preventDefault();
    const item = newEquipment.trim();
    if (!item) return;
    setLocalCharacter((prev) => ({ ...prev, equipment: [...prev.equipment, item] }));
    setNewEquipment('');
  };

  const renameEquipment = (itemIndex: number, value: string): void => {
    setLocalCharacter((prev) => ({
      ...prev,
      equipment: prev.equipment.map((item, i) => (i === itemIndex ? value : item)),
    }));
  };

  const deleteEquipment = (itemIndex: number): void => {
    setLocalCharacter((prev) => ({
      ...prev,
      equipment: prev.equipment.filter((_, i) => i !== itemIndex),
    }));
  };

  const toggleEditMode = (): void => {
    setIsEditMode((prev) => !prev);
  };

  // Esc closes the editor (changes are already saved).
  useEffect(() => {
    if (!isEditMode) return;
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && !isModalOpen) {
        closedFromKeyboard.current = true;
        setIsEditMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isEditMode, isModalOpen]);

  // Keyboard users get focus back on "Edit" after closing the editor. Touch and mouse
  // users don't, so no focus ring flashes up after a tap.
  useEffect(() => {
    if (wasEditing.current && !isEditMode && closedFromKeyboard.current) {
      editButtonRef.current?.focus();
    }
    closedFromKeyboard.current = false;
    wasEditing.current = isEditMode;
  }, [isEditMode]);

  // Notes grow with their content instead of scrolling inside a tiny box.
  useLayoutEffect(() => {
    const el = notesRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [localCharacter.notes, isEditMode]);

  const rollAttack = (): void => {
    setIsAttackRolling(true);
    setAttackRoll(null);

    setTimeout(() => {
      setAttackRoll(Math.floor(Math.random() * 6) + 1);
      setIsAttackRolling(false);
    }, rollDuration);
  };

  const rollDefense = (): void => {
    setIsDefenseRolling(true);
    setDefenseRoll(null);

    setTimeout(() => {
      setDefenseRoll(Math.floor(Math.random() * 6) + 1);
      setIsDefenseRolling(false);
    }, rollDuration);
  };

  const incrementLife = (): void => {
    setLocalCharacter((prev) => ({
      ...prev,
      currentLife: Math.min(toNumber(prev.currentLife) + 1, toNumber(prev.fullLife)),
    }));
  };

  const decrementLife = (): void => {
    setLocalCharacter((prev) => ({
      ...prev,
      currentLife: Math.max(toNumber(prev.currentLife) - 1, 0),
    }));
  };

  const handleImportCharacter = (): void => {
    setIsModalOpen(true);
  };

  const confirmImportCharacter = (): void => {
    setIsModalOpen(false);
    const foundCharacter = importedCharacters.find((c) => c.id === selectedImportedCharacter);
    if (foundCharacter) {
      const updatedCharacter: Character = {
        ...foundCharacter,
        key: localCharacter.key,
      };
      setCharacter(updatedCharacter);
      setActiveCharacterId(updatedCharacter.id);
      onImport(foundCharacter.key, foundCharacter.id); // Clear the character from the original dungeon
      toggleEditMode();
    }
  };

  const cancelImportCharacter = (): void => {
    setIsModalOpen(false);
  };

  const doneButton = (
    <button
      onClick={(e) => {
        // detail is 0 when a button is activated with Enter/Space rather than a pointer.
        closedFromKeyboard.current = e.detail === 0;
        toggleEditMode();
      }}
      className={editToggleClass}
    >
      <Check size={16} />
      Done
    </button>
  );

  const fullLife = num('fullLife');
  const attack = num('attack');
  const defense = num('defense');

  return (
    <div className="ui-panel ui-panel--tabbed dark:bg-gray-800 dark:text-white p-3 sm:p-4 bg-gray-100 rounded-b rounded-tr">
      {isEditMode ? (
        <div className="flex flex-col gap-6">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm dark:text-slate-400 text-gray-500 pt-2">
              Changes save automatically.
              <span className="hidden [@media(pointer:fine)]:inline"> Press Esc to close.</span>
            </p>
            {doneButton}
          </div>

          <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="name" className={labelClass}>
                Name
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={localCharacter.name}
                onChange={handleTextChange}
                placeholder="Name"
                className={textInputClass}
              />
            </div>
            <div>
              <label htmlFor="class" className={labelClass}>
                Class
              </label>
              <input
                type="text"
                id="class"
                name="class"
                value={localCharacter.class}
                onChange={handleTextChange}
                placeholder="Class"
                className={textInputClass}
              />
            </div>
          </section>

          <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-3 gap-y-4">
            <div>
              <label htmlFor="level" className={labelClass}>
                Level
              </label>
              <NumberStepper
                id="level"
                label="Level"
                value={num('level')}
                onChange={(v) => setNumber('level', v)}
                min={1}
              />
            </div>
            <div>
              <label htmlFor="attack" className={labelClass}>
                Attack
              </label>
              <NumberStepper
                id="attack"
                label="Attack"
                value={attack}
                onChange={(v) => setNumber('attack', v)}
              />
            </div>
            <div>
              <label htmlFor="defense" className={labelClass}>
                Defense
              </label>
              <NumberStepper
                id="defense"
                label="Defense"
                value={defense}
                onChange={(v) => setNumber('defense', v)}
              />
            </div>
            <div>
              <label htmlFor="currentLife" className={labelClass}>
                Life
              </label>
              <NumberStepper
                id="currentLife"
                label="Life"
                value={num('currentLife')}
                onChange={(v) => setNumber('currentLife', v)}
                min={0}
                max={fullLife}
              />
            </div>
            <div>
              <label htmlFor="fullLife" className={labelClass}>
                Max life
              </label>
              <NumberStepper
                id="fullLife"
                label="Max life"
                value={fullLife}
                onChange={setFullLife}
                min={0}
              />
            </div>
          </section>

          <section>
            <label htmlFor="gold" className={labelClass}>
              Gold
            </label>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <NumberStepper
                id="gold"
                label="Gold"
                value={num('gold')}
                onChange={(v) => setNumber('gold', v)}
                min={0}
              />
              <form
                className="inline-flex items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  adjustGold(1);
                }}
              >
                <input
                  type="text"
                  inputMode="numeric"
                  value={goldAmount}
                  onChange={(e) => setGoldAmount(e.target.value.replace(/\D/g, ''))}
                  placeholder="Amount"
                  aria-label="Gold amount to gain or spend"
                  className={`${textInputClass} w-24`}
                />
                <button
                  type="submit"
                  disabled={!goldAmount}
                  className="h-10 px-3 rounded bg-green-500 text-white hover:bg-green-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Gain
                </button>
                <button
                  type="button"
                  onClick={() => adjustGold(-1)}
                  disabled={!goldAmount}
                  className="h-10 px-3 rounded bg-red-500 text-white hover:bg-red-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Spend
                </button>
              </form>
            </div>
          </section>

          <section className="max-w-2xl">
            <h3 className="text-lg font-semibold mb-2">Equipment</h3>
            <ul className="flex flex-col gap-2">
              {localCharacter.equipment.map((item, index) => (
                <li key={index} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={item}
                    onChange={(e) => renameEquipment(index, e.target.value)}
                    aria-label={`Equipment ${index + 1}`}
                    className={textInputClass}
                  />
                  <button
                    onClick={() => deleteEquipment(index)}
                    className={`${iconButtonClass} bg-red-500 text-white hover:bg-red-600`}
                    aria-label={`Remove ${item || 'item'}`}
                    title="Remove"
                  >
                    <X size={16} />
                  </button>
                </li>
              ))}
            </ul>
            <form className="flex items-center gap-2 mt-2" onSubmit={addEquipment}>
              <input
                type="text"
                value={newEquipment}
                onChange={(e) => setNewEquipment(e.target.value)}
                placeholder="Add equipment…"
                aria-label="New equipment"
                enterKeyHint="done"
                className={textInputClass}
              />
              <button
                type="submit"
                disabled={!newEquipment.trim()}
                className={`${iconButtonClass} bg-green-500 text-white hover:bg-green-600 disabled:opacity-40 disabled:cursor-not-allowed`}
                aria-label="Add equipment"
                title="Add equipment"
              >
                <Plus size={16} />
              </button>
            </form>
          </section>

          <section className="max-w-2xl">
            <h3 className="text-lg font-semibold mb-2">Spells</h3>
            {localCharacter.spells.length > 0 && (
              <p className="text-sm dark:text-slate-400 text-gray-500 mb-2">Name · slots</p>
            )}
            <ul className="flex flex-col gap-2">
              {localCharacter.spells.map((spell, index) => (
                <li key={index} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={spell.name}
                    onChange={(e) => setSpellName(index, e.target.value)}
                    aria-label={`Spell ${index + 1} name`}
                    className={textInputClass}
                  />
                  <NumberStepper
                    label={`${spell.name || 'spell'} slots`}
                    value={toNumber(spell.slots)}
                    onChange={(v) => setSpellSlots(index, v)}
                    min={0}
                    max={20}
                  />
                  <button
                    onClick={() => deleteSpell(index)}
                    className={`${iconButtonClass} bg-red-500 text-white hover:bg-red-600`}
                    aria-label={`Remove ${spell.name || 'spell'}`}
                    title="Remove"
                  >
                    <X size={16} />
                  </button>
                </li>
              ))}
            </ul>
            <form className="flex items-center gap-2 mt-2" onSubmit={addSpell}>
              <input
                type="text"
                value={newSpell.name}
                onChange={(e) => setNewSpell({ ...newSpell, name: e.target.value })}
                placeholder="Add spell…"
                aria-label="New spell name"
                enterKeyHint="done"
                className={textInputClass}
              />
              <NumberStepper
                label="New spell slots"
                value={newSpell.slots}
                onChange={(slots) => setNewSpell({ ...newSpell, slots })}
                min={0}
                max={20}
              />
              <button
                type="submit"
                disabled={!newSpell.name.trim()}
                className={`${iconButtonClass} bg-green-500 text-white hover:bg-green-600 disabled:opacity-40 disabled:cursor-not-allowed`}
                aria-label="Add spell"
                title="Add spell"
              >
                <Plus size={16} />
              </button>
            </form>
          </section>

          <section>
            <label htmlFor="notes" className="text-lg font-semibold block mb-2">
              Notes
            </label>
            <textarea
              ref={notesRef}
              id="notes"
              name="notes"
              rows={4}
              value={localCharacter.notes}
              onChange={handleTextChange}
              placeholder="Skills, traits, reminders…"
              className="block w-full p-2 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded resize-none overflow-hidden"
            />
          </section>

          {importedCharacters.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer dark:text-slate-400 text-gray-600">
                Bring in a character from another dungeon
              </summary>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <select
                  value={selectedImportedCharacter ?? ''}
                  onChange={(e) => setSelectedImportedCharacter(e.target.value)}
                  className="h-10 min-w-0 max-w-full dark:bg-gray-800 bg-white border border-gray-300 rounded px-1 text-ellipsis"
                  aria-label="Character to migrate"
                >
                  {importedCharacters.map((char, i) => (
                    <option className="text-ellipsis" key={i + 1} value={char.id}>
                      {char.name} {char.class} Level: {char.level}
                    </option>
                  ))}
                </select>
                <button
                  className="h-10 bg-blue-500 text-white px-3 rounded hover:bg-blue-600 transition-colors"
                  onClick={handleImportCharacter}
                >
                  Migrate
                </button>
              </div>
              {isModalOpen && (
                <ConfirmModal
                  title="Confirm Migration"
                  text="The character will be removed from the original dungeon and the current slot will be entirely rewritten. Are you sure you want to migrate the character?"
                  isOpen={isModalOpen}
                  onClose={cancelImportCharacter}
                  onConfirm={confirmImportCharacter}
                />
              )}
            </details>
          )}

          <div className="flex justify-end">{doneButton}</div>
        </div>
      ) : (
        <div>
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 min-h-[2.5rem] min-w-0">
              <p className="text-sm dark:text-slate-400 text-gray-500 mb-0">
                <strong>Level:</strong> {localCharacter.level}
              </p>
              <div className="flex items-center gap-2">
                <p className="text-sm dark:text-slate-400 text-gray-500 mb-0">
                  <strong>Life:</strong> {localCharacter.currentLife}/{localCharacter.fullLife}
                </p>
                <button
                  onClick={incrementLife}
                  className="bg-green-500 text-white px-2 py-1 rounded hover:bg-green-600 transition-colors"
                  aria-label="Heal 1"
                >
                  +1
                </button>
                <button
                  onClick={decrementLife}
                  className="bg-red-500 text-white px-2 py-1 rounded hover:bg-red-600 transition-colors"
                  aria-label="Take 1 damage"
                >
                  -1
                </button>
              </div>
              <p className="text-sm dark:text-slate-400 text-gray-500 mb-0">
                <strong>Gold:</strong> {localCharacter.gold}
              </p>
            </div>
            <button ref={editButtonRef} onClick={toggleEditMode} className={editToggleClass}>
              <Pencil size={16} />
              Edit
            </button>
          </div>

          <div className="flex flex-col gap-3 mb-4">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-sm dark:text-slate-400 text-gray-500">
                <strong>Attack:</strong> {character.attack}
              </span>
              <button
                onClick={rollAttack}
                disabled={isAttackRolling}
                aria-label="Roll attack"
                className="bg-gradient-to-r from-green-500 to-emerald-600 text-white px-3 py-2 h-[40px] rounded
                           hover:from-green-600 hover:to-emerald-700 transition-all duration-300
                           shadow-lg hover:shadow-xl
                           disabled:opacity-50 disabled:cursor-not-allowed
                           font-medium flex items-center gap-2"
              >
                <div className={`flex ${isAttackRolling ? 'animate-bounce' : ''}`}>
                  <Dice6
                    className={`inline-block ${isAttackRolling ? 'animate-spin' : ''}`}
                    size={20}
                  />
                </div>
              </button>
              {attackRoll !== null && (
                <div className="animate-bounce-in">
                  <div className="bg-gradient-to-br from-green-500 to-emerald-600 text-white px-2 py-1 rounded shadow-lg flex items-center justify-center min-w-[40px] h-[40px]">
                    <p className="text-2xl font-bold">{attackRoll}</p>
                  </div>
                </div>
              )}
              {attackRoll !== null && (
                <span className="text-sm dark:text-white text-gray-700">
                  ({attack >= 0 ? '+' : ''}
                  {attack})
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-sm dark:text-slate-400 text-gray-500">
                <strong>Defense:</strong> {character.defense}
              </span>
              <button
                onClick={rollDefense}
                disabled={isDefenseRolling}
                aria-label="Roll defense"
                className="bg-gradient-to-r from-yellow-500 to-amber-600 text-white px-3 py-2 h-[40px] rounded
                           hover:from-yellow-600 hover:to-amber-700 transition-all duration-300
                           shadow-lg hover:shadow-xl
                           disabled:opacity-50 disabled:cursor-not-allowed
                           font-medium flex items-center gap-2"
              >
                <div className={`flex ${isDefenseRolling ? 'animate-bounce' : ''}`}>
                  <Dice6
                    className={`inline-block ${isDefenseRolling ? 'animate-spin' : ''}`}
                    size={20}
                  />
                </div>
              </button>
              {defenseRoll !== null && (
                <div className="animate-bounce-in">
                  <div className="bg-gradient-to-br from-amber-400 to-orange-500 text-white px-2 py-1 rounded shadow-lg flex items-center justify-center min-w-[40px] h-[40px]">
                    <p className="text-2xl font-bold">{defenseRoll}</p>
                  </div>
                </div>
              )}
              {defenseRoll !== null && (
                <span className="text-sm dark:text-white text-gray-700">
                  ({defense >= 0 ? '+' : ''}
                  {defense})
                </span>
              )}
            </div>
          </div>

          <div className="mt-4 space-y-6">
            <div className="md:w-1/2">
              <h3 className="text-sm dark:text-slate-400 text-gray-500 font-semibold mb-1">
                Equipment
              </h3>
              <ul className="text-sm dark:text-slate-300 text-gray-700 list-none">
                {localCharacter.equipment.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="md:w-1/2 mt-4 md:mt-0">
              <h3 className="text-sm dark:text-slate-400 text-gray-500 font-semibold mb-1">
                Spells
              </h3>
              <ul className="flex flex-col gap-2 sm:gap-1 text-sm dark:text-slate-300 text-gray-700 list-none">
                {localCharacter.spells.map((spell, index) => (
                  <li key={index} className="flex flex-wrap items-center gap-y-1">
                    {spell.name}
                    <div className="ml-2 flex flex-wrap gap-1.5 sm:gap-1">
                      {spell.checkedSlots.map((checked, i) => (
                        <button
                          key={i}
                          className={`spell-pip w-6 h-6 sm:w-4 sm:h-4 border rounded ${
                            checked ? 'bg-green-500' : 'bg-red-500'
                          }`}
                          onClick={() => toggleSlotChecked(index, i)}
                          aria-label={`${spell.name} slot ${i + 1}: ${checked ? 'available' : 'used'}`}
                        />
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-4 text-sm dark:text-slate-400 text-gray-500">
            <strong>Notes:</strong>
            <p className="whitespace-pre-wrap text-sm dark:text-slate-300 text-gray-700 mt-1">
              {localCharacter.notes}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
