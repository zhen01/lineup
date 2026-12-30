# Lineup · Otter Bay v0.4

[Technical research · Board physics, chase camera and breaking waves](RESEARCH.md)

[Surf school · Ten stages, board selection and practice notes](CURRICULUM.md)

[Development roadmap](ROADMAP.md) · [Agent instructions](AGENTS.md) · [Game design](DESIGN.md) · A sea otter named Otter, an orange longboard and a quiet cove. Tap Sound on to start the optional original Sound-generated shore ambience. Tap Mute for silence.

Open docs/index.html offline. For Pages use main and /docs where available.

## Development
Use Node 22+, npm ci, then npx vite. Run bash build.sh (requires Python 3) to rebuild docs/index.html. Three.js renders the scene in WebGL 2. Canvas 2D is the fallback. Run node preview.mjs with Chrome installed for desktop and touch smoke tests.

## Play
1. Study the wave from shore. Move with ← → or drag. In Academy, try the white ring on wave one. Choose the longer slope with A or D, or pass with P.
2. Auto looks toward shore after you commit. Hold ↑, W or the on-screen paddle button. Watch for lift at the tail and acceleration. The bar shows paddle speed. When the board glides, release and press Space or Pop up.
3. Steer along the open face for up to seven seconds. Crossing into the foam or running too far out ends the ride. The score measures the catch alone.
4. Choose 1 Wide, 2 Ahead, 3 Back or 4 Board to lock a view. Hold Q to glance behind, then release to return. Direction inputs follow the screen. Looking toward shore reverses the direction seen from the beach. Auto restores automatic camera selection. WebGL 2 is required for camera changes.

The handbook pauses the simulation. Academy shows the target, Free Surf randomizes conditions, Daily seeds ten scenarios with the local calendar date. Retry replaces the wave score. High scores are local to your browser if storage is available.

## Model
An asymmetric Gaussian shapes the crest. The long shoulder defines the opening direction. A scripted break moves along it. Correct read earns 40, positioning and timing 30 each. Passing a closeout or occupied wave earns 100. Replay samples the approach against the target. It does not record free steering after takeoff. This is a simplified visual exercise, not ocean physics or safety instruction.
Reading: https://tutorials.barefootsurftravel.com/articles/how-to-read-waves/ and https://tutorials.barefootsurftravel.com/articles/positioning-for-waves/
