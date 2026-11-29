# Four Against Darkness Companion App

This is a web-based companion app for the solo tabletop role-playing game "Four Against Darkness" by Andrea Sfiligoi. This app is designed to enhance your gaming experience by providing digital tools to manage your dungeon, characters, and encounters.

## Disclaimer

This companion app is not part of the official Four Against Darkness game and is not affiliated with or endorsed by Ganesha Games. Four Against Darkness is a game by Andrea Sfiligoi, published by Ganesha Games.

## Features

### Core Features

- **Dungeon Rolling**: Use the dice roll buttons at the top of the page to define room shape, contents, encounters, and treasure
- **Dungeon Grid**: A digital representation of your dungeon layout to track your exploration
- **Dungeon Generation**: Use the "Generate" button in the Dungeon Map section to automatically create a random dungeon layout with rooms and corridors
- **Character Management**: Keep track of four heroes, including their stats, equipment, and spells
- **Encounter Tracking**: Manage and track various encounters throughout your adventure
- **Adventure Logging**: Keep track of your adventures with short log entries
- **Persistent Storage**: Your dungeon, characters, and encounters are automatically saved
- **Save/Load Functionality**: Export your dungeon to a JSON file and load it on different devices
- **Works Offline**: After the first visit, a service worker keeps the whole app (including the Old-school fonts) cached, so you can keep playing, saving and loading without a connection. When a new version is deployed, the app offers to reload into it

### Additional Features

- **Dark Mode**: Toggle between light and dark mode using the theme button in the top right corner
- **Character Migration**: Characters can be migrated from previous dungeons to new adventures - look for the migration button in edit mode when creating a new character

## Getting Started

### Prerequisites

- Node.js (version 18 or higher)
- npm (usually comes with Node.js)
- npm install --global yarn

### Installation

1. Clone the repository:

   ```
   git clone https://github.com/sergesarapov/4ad-companion.git
   ```

2. Navigate to the project directory:

   ```
   cd 4ad-companion
   ```

3. Install the dependencies:

   ```
   yarn
   ```

4. Start the development server:

   ```
   yarn start
   ```

5. Open your browser and visit `http://localhost:3000` to see the app running.

## Usage

- Use the Dungeon Grid to map out your adventure.
- Add and manage up to four characters in the Characters section.
- Track encounters in the Encounters section. Add new encounters as you progress through your adventure.
- All data is automatically saved to your browser's local storage.

## Technologies Used

- React
- React Router
- Tailwind CSS

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is open source.

## Acknowledgments

- Andrea Sfiligoi and Ganesha Games for creating the amazing "Four Against Darkness" game.
- All the solo RPG enthusiasts who inspired this project.

## Contact

If you have any questions, feel free to reach out or open an issue in this repository.

---

Remember to support the original game creators by purchasing "Four Against Darkness" and its supplements from [Ganesha Games](https://www.ganeshagames.net/).
