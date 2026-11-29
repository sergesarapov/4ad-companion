# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.4.0] - 2026-11-29

### Added
- Optional **Old-school** style, layered over light/dark: parchment & ink in light mode, blue JRPG menu windows in dark mode
  - Pixel fonts (Pixelify Sans, Press Start 2P, VT323 for digits), self-hosted and SIL OFL 1.1 licensed
  - High-contrast map markers (encounter numbers, searched marks, mountains)
- Works offline: a service worker caches the app after the first visit, so dungeons open, save and load with no connection
  - "Ready to play offline" and "New version available · Reload" notices
  - Offline badge under the title while the device has no connection
- Undo for map drawing and dungeon generation (button and Ctrl/Cmd+Z)
- Touch drawing on the map: tap toggles a cell, press-and-hold then drag draws; swiping scrolls and pinching zooms without drawing
- Character editor: −/+ steppers for stats, Gain/Spend for gold, inline-editable equipment and spells, Enter to add, auto-growing notes, Done button and Esc to close

### Changed
- Map cells shrink to fit phone screens so all 20 columns stay visible
- Tap tools (doors, encounters, terrain) act on tap rather than on touch-down
- Header toggles are stacked so they don't squash the title on mobile
- Edit and Done sit in the same spot on character cards; tighter mobile spacing across panels, tabs and modals
- Saved theme is applied before first paint, removing the flash of the wrong theme on load
- Node.js pinned to 26.x (`engines` in `package.json`, `.nvmrc`)

### Fixed
- Drawing over existing floor no longer erases doors, encounters or terrain
- Fast mouse drags no longer leave gaps in drawn lines
- Life +/− on older saves where stats were stored as text ("3" + 1 became "31")
- Spell slot boxes no longer touch each other on mobile

## [0.3.0] - 2026-05-11

### Added
- "Searched" mark for map cells
- "Support the developer" link in the footer

### Changed
- Dungeon Exploration dice show which dice they roll: Tile (d66), Contents (2d6), Outcome (d6)
- Attack and defense inputs accept negative values

### Fixed
- Page container fills the screen height, and the dungeon grid is separated from the header on mobile

## [0.2.0] - 2026-01-17

### Changed
- Migrated entire project from JavaScript to TypeScript
- Converted all `.js` and `.jsx` files to `.ts` and `.tsx`
- Added TypeScript configuration (`tsconfig.json`)
- Added type definitions for all components and utilities

### Added
- Set up Jest testing framework with TypeScript support
- Added initial test suite for components
- Configured Jest with `jest.config.ts`

## [0.1.0] - Previous Release

### Added
- Initial release of Four Against Darkness Companion
- Character creation and management
- Dungeon grid drawing and navigation, with doors, terrain and encounter markers
- Random dungeon generation
- Dice rolling functionality
- Encounter tracking
- Adventure log
- Drag-and-drop reordering of character tabs
- Save to and load from a JSON file
- Help dialog
- Dark mode support
