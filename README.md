# Desk Flick

A one-room office paper toss game. Open `index.html` in a browser. The room art and paper sprite are bundled with the game, so it runs offline without an install or local server.

## Play

- Grab the paper ball, flick the mouse or drag with a finger, and release. The last 84 ms of movement determines the launch speed and direction.
- **Example** shows a shot that makes it into the bin. **Replay** reruns your most recent throw without changing the score.
- **Show flight path** displays the trajectory and an arrow for the release velocity.
- With the playfield focused, **Up and Down** change the launch angle, **Left and Right** change power, and **Space** throws.

## Physics

The simulation runs at 120 fixed steps per second. It applies gravity and simple drag, resolves collisions with the basket sides, room edges and floor, and scores once a ball drops through the mouth. Replays use the original release position and velocity.

Open `tests/index.html` to run the offline physics checks. They cover pointer sampling, scoring, misses, wall rebounds, and deterministic replay.

## Artwork

The [office backdrop](assets/office.png) and [paper ball sprite](assets/paper.png) were made with built-in image generation. The wastebasket is drawn in the game from its collision geometry. [Generation prompts](assets/PROMPTS.md).
