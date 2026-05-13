# Game Design Document: Marble Wars

## 1. Project Overview
**Title:** Marble Wars
**Genre:** Turn-based Strategy / Board Game
**Platform:** Web App
**Inspiration:** Abalone-style mechanics with a "Last Man Standing" win condition.

## 2. Game Mechanics

### 2.1 The Board
- **Shape:** Hexagonal grid.
- **Size:** Each side of the hexagon consists of 5 holes (total of 61 positions on the board).
- **The Trough:** A visual outer gutter surrounding the board where pushed-off marbles collect.

### 2.2 The Pieces
- **Players:** 2 Players (Black vs. White).
- **Starting Count:** 14 marbles per player.
- **Initial Setup:** Marbles are arranged in a specific formation on opposite sides of the hexagon (standard Abalone starting positions).

### 2.3 Movement Rules
- **Turns:** Players alternate turns.
- **Action:** A player can move a "line" of their marbles (1, 2, or 3 marbles in a row) one space.
- **Direction:**
    - **In-line:** Moving marbles along the axis of the line.
    - **Broadside:** Moving marbles perpendicular to the line (shifting the whole row sideways).
- **Pushing (Sumito):**
    - A player can push an opponent's marbles if they have a numerical advantage in a line.
    - 3 marbles can push 2 or 1 enemy marbles.
    - 2 marbles can push 1 enemy marble.
    - 1 marble cannot push any enemy marbles.
    - Pushing is only possible in an "in-line" move.
    - You cannot push more than 3 of your own marbles at once.

### 2.4 Winning Conditions
- **Objective:** Push all of the opponent's marbles off the board.
- **Victory:** The winner is the last person with at least one marble remaining on the board.

## 3. Technical Requirements (Web App)

### 3.1 Tech Stack
- **Frontend:** React.js or Vanilla HTML5/CSS/JavaScript.
- **Rendering:** SVG or HTML5 Canvas for the hexagonal grid.
- **State Management:** Logic to handle hexagonal coordinates (using Axial or Cube coordinate systems).

### 3.2 Key Components
- **HexGrid Controller:** Handles the mathematical mapping of clicks to hex-cell coordinates.
- **Movement Validator:** Logic engine to check if a move is legal (Sumito rules, boundary checks).
- **Physics/Animation:** Smooth transitions when marbles slide from one hole to another.
- **UI Overlay:** Turn indicator, marble count tracker, and "Game Over" modal.

## 4. Visual Design
- **Theme:** Minimalist and tactile.
- **Board:** Matte black or dark wood texture for the hexagon frame.
- **Marbles:** High-gloss spheres (Obsidian Black and Pearl White) with subtle shadows.
- **Animations:** Subtle "click" sounds and sliding animations to emphasize the physical feel of pushing weight.

## 5. Development Roadmap
1. **Phase 1:** Core Hexagonal Grid rendering and coordinate system setup.
2. **Phase 2:** Basic single-piece movement and turn switching.
3. **Phase 3:** Multi-piece selection and line movement logic.
4. **Phase 4:** Implementation of Sumito (pushing) mechanics and edge-detection.
5. **Phase 5:** Win condition logic and UI/UX polishing.
