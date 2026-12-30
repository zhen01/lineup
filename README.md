# Lineup · Otter Bay v0.2

[Surf school · Ten stages, board selection and practice notes](CURRICULUM.md)

[Design outline and roadmap](DESIGN.md) · A sea otter named Otter, an orange longboard and a quiet cove. Tap Sound on to start the optional original Sound-generated shore ambience. Tap Mute for silence.

Open docs/index.html offline. For Pages use main and /docs where available.

## Development
Use Node 22+, npm ci, then npx vite. Run bash build.sh (requires Python 3) to rebuild docs/index.html. The Phaser MIT license is included.

## Play
Read the shoulder from shore. Pick screen left, screen right, or pass. Click or tap the water to paddle laterally, or hold an arrow key. Take off with Space or the button as the crest reaches the dashed line. The handbook pauses the simulation. Academy shows the target, Free Surf randomizes conditions, Daily seeds ten scenarios with the local calendar date. Retry replaces the wave score. High scores are local to your browser if storage is available.

## Model
An asymmetric Gaussian shapes the crest. The long shoulder defines the opening direction. A scripted break moves along it. Correct read earns 40, positioning and timing 30 each. Passing a closeout or occupied wave earns 100. Replay compares approximate sampled movement to a reference. This is a simplified visual exercise, not ocean physics or safety instruction.
Reading: https://tutorials.barefootsurftravel.com/articles/how-to-read-waves/ and https://tutorials.barefootsurftravel.com/articles/positioning-for-waves/
