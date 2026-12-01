# Physics Arcade Artwork

Four original level backgrounds and transparent sprite sheets. The Crane Drop demo shows how the pieces fit together in play. Artwork was made with built-in image generation.

## Crane Drop

[Level background](crane-drop/background.png) · [Sprite sheet](crane-drop/sprites.png) · [Gameplay mockup](crane-drop/demo.png)

The background provides the fixed rail and floor. The trolley, hook, crate, and target remain separate so they can move independently. Attach the cable between the bottom-center of the trolley and the top of the hoist block. Use the crate’s lifting eye as the attachment point. A cable drawn between those points can change length and angle while the load swings. Align the top of the landing plate with the floor contact plane.

## Tray Run

[Level background](tray-run/background.png) · [Sprite sheet](tray-run/sprites.png)

Align the cart’s wheels to the floor. Its top edge is the cup’s resting surface. The cup, saucer, and coffee spill stay separate for delivery and spill states.

## Wind Tunnel

[Level background](wind-tunnel/background.png) · [Sprite sheet](wind-tunnel/sprites.png)

The glider is the moving sprite. Its nose points right. Place hoops in the open flight lane and use the air streaks to show a gust. The nozzle can mark a fixed air source in a later level.

## Spin Table

[Level background](spin-table/background.png) · [Sprite sheet](spin-table/sprites.png)

The overhead board provides the tabletop boundary. Use the top’s spindle as its rotation center. The second pose shows a wobble. Use the peg as an obstacle and the ring as a practice target.

## Sprite sheet layout

Each transparent sheet is 1254 × 1254 px. Its four 627 × 627 px cells start at (0, 0), (627, 0), (0, 627), and (627, 627), measured from the top-left corner. Backgrounds and the demo are 1672 × 941 px.

| Game | Top left | Top right | Bottom left | Bottom right |
| --- | --- | --- | --- | --- |
| Crane Drop | Rail trolley | Hoist block and hook | Cargo crate | Landing plate |
| Tray Run | Serving cart | Cup | Saucer | Coffee spill |
| Wind Tunnel | Paper glider | Checkpoint hoop | Gust streaks | Vent nozzle |
| Spin Table | Upright top | Wobbling top | Bumper peg | Practice ring |

[Image generation prompts](PROMPTS.md)
