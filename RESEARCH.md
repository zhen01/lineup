# Technical research · How Otter should ride a wave

[Roadmap](ROADMAP.md) · [Agent contract](AGENTS.md) · [Teaching goals](CURRICULUM.md)

**Decision for the first prototype:** use one moving wave surface, simulate the board at 60 Hz, and make the camera and Otter follow the resulting ride. Test two routes from the same takeoff before adding new surf spots. These are design proposals based on static source inspection. No external game was benchmarked or playtested for this review. All source links pin the reviewed revisions.

## Where Lineup starts

In [v0.4 movement](https://github.com/zhen01/lineup/blob/5ec8ef67aacce33b31562695435ef8ed5b3a0f28/main.ts#L158-L190), the rider moves sideways toward a target, advances at a constant rate after takeoff and reaches a seven-second cutoff. The [replay](https://github.com/zhen01/lineup/blob/5ec8ef67aacce33b31562695435ef8ed5b3a0f28/main.ts#L330-L355) reconstructs a post-takeoff line from elapsed time. It cannot explain the player's actual carve. The [water sampler](https://github.com/zhen01/lineup/blob/5ec8ef67aacce33b31562695435ef8ed5b3a0f28/ocean.ts#L158-L180) already combines the broad wave with small ripples. Split those components before using slope to drive board motion.

## A · Board control and the catch

### surf-js

- [Board contact](https://github.com/lalomorales22/surf-js/blob/d54f977a55b07b2afb3138d7815b91cd8721ef67/index.php#L2987-L3000). Center, nose, tail and rail samples inform board height and orientation. Damping prevents every change in water height from snapping the board into a new pose.
- [Takeoff quality](https://github.com/lalomorales22/surf-js/blob/d54f977a55b07b2afb3138d7815b91cd8721ef67/index.php#L3033-L3046). Time since the catch and face steepness carry consequences into the pop-up. A late entry can bury the nose. An early entry can lose speed.
- [Carving](https://github.com/lalomorales22/surf-js/blob/d54f977a55b07b2afb3138d7815b91cd8721ef67/index.php#L3383-L3402). The slope accelerates the board. Smoothed lean requests a turn across the travel direction. Available grip varies with speed and board type. An excessive request becomes slip, speed loss and spray. [Board presets](https://github.com/lalomorales22/surf-js/blob/d54f977a55b07b2afb3138d7815b91cd8721ef67/index.php#L2898-L2910) separate glide and turning characteristics.

**Lineup experiment.** Rotate five probe offsets with the board. Use fore–aft height difference for pitch and rail difference for local water tilt. Keep deliberate rider bank separate from that tilt. Project downhill acceleration onto the playable face, limit lateral force by grip and preserve forward velocity when input ends. Start with one forgiving longboard. Make a mistimed pop-up produce a recoverable loss of glide before adding wipeout penalties. Keep the current Academy scoring isolated.

### Wave Ride

[Ride stepping and speed](https://github.com/StarKnightt/wave-ride/blob/9b5c3a223c12518b8d75bdd8998a0f7db1a3f8eb/src/ride/ride.js#L13-L85) use a fixed 120 Hz accumulator. Climbing costs speed and descending adds it. The rider starts in motion. That leaves the paddle-to-glide transition for us to design.

**Choice.** Keep the agreed 60 Hz tick. Compare 120 Hz only if fast-turn traces reveal instability. Start with slope-driven acceleration. Adding a second downhill speed bonus would count the same descent twice. Avoid transplanting constants across different world scales.

## B · Camera, body and water

### Give player input one path to the board

Wave Ride [smooths lean from yaw rate](https://github.com/StarKnightt/wave-ride/blob/9b5c3a223c12518b8d75bdd8998a0f7db1a3f8eb/src/ride/ride.js#L65-L92). In surf-js, lean helps produce the turn. Combining both as physics inputs would create a feedback loop.

For Otter: steering → requested bank → grip-limited turn → actual path. Animate the torso from the requested bank and use measured turn rate for secondary reactions. Anchor paws and feet to the deck. Emit spray and hiss from measured slip and speed. A hard turn at rest should produce little spray.

[Wave Ride camera placement](https://github.com/StarKnightt/wave-ride/blob/9b5c3a223c12518b8d75bdd8998a0f7db1a3f8eb/src/ride/ride.js#L132-L155) uses the wave-relative pose, crouch and speed to frame the ride. Build a separate chase rig for Otter. Locate the board first, aim ahead along velocity, ease the camera toward the target, then check that the board and open shoulder fit. At low speed, blend toward board heading to avoid an unstable aim. Keep horizon roll independent of bank. Disable speed-based field-of-view changes in reduced motion. [WebGPU setup](https://github.com/StarKnightt/wave-ride/blob/9b5c3a223c12518b8d75bdd8998a0f7db1a3f8eb/src/main.js#L19-L26) is specific to that project. Keep Lineup on WebGL 2 with Canvas fallback.

### ShoreBreak

- [Break schedule](https://github.com/cryptomanavan/ShoreBreak/blob/11c8c057db671628ef2dbc308ab9fe0f233f48dc/src/core/schedule.js#L137-L153) lets the two sides peel at different times. [Stage interpolation](https://github.com/cryptomanavan/ShoreBreak/blob/11c8c057db671628ef2dbc308ab9fe0f233f48dc/src/glsl/breaker.js#L64-L102) uses the same data to evaluate wave shape in JavaScript and generate shader logic.
- [Water probes](https://github.com/cryptomanavan/ShoreBreak/blob/11c8c057db671628ef2dbc308ab9fe0f233f48dc/src/water/SurfaceProbe.js#L15-L29) account for horizontal displacement when querying a world position. [Asynchronous readback](https://github.com/cryptomanavan/ShoreBreak/blob/11c8c057db671628ef2dbc308ab9fe0f233f48dc/src/water/SurfaceProbe.js#L48-L65) limits pending requests and rejects invalid or obsolete results.

**Choice.** Define an arrival time along the crest. At each tick, compare local time with arrival to find the open face, lip and broken section. Mirror the same event for left and right tests. Feed that schedule to gameplay and rendering. A single signed distance to breaking foam should explain both an impending loss of the line and the visible warning.

Keep the broad surface CPU-readable and deterministic. Apply small chop, glitter and foam texture as visual detail. A five-point footprint on the board differs from ShoreBreak's world-axis probe. Do not introduce GPU readback into the gameplay clock. If horizontal mesh displacement becomes significant, check that the crest under the rendered nose still matches its gameplay coordinates.

## C · Tests that can disprove the design

Use one named seed, the same starting snapshot and timestamped inputs. Record tick, position, speed, heading, bank, slip, pitch, local slope, distance to foam, camera mode and end reason. Store the actual ride after takeoff. Offer review after exit.

| Experiment | Pass signal | Investigate first if it fails |
| --- | --- | --- |
| Hold left, coast, hold right in separate runs | Three distinct arcs at one and two seconds. On release the board levels and retains momentum. | Direct position writes or camera-relative force applied twice |
| Descend versus trim toward the flat shoulder | Speed diverges in a way that matches the recorded slope. | Constant drift or double-counted gravity |
| Repeat with cosmetic chop disabled | Same trajectory and catch result. The water still appears to touch the board. | Decorative noise entering the physics sampler |
| Mirror the break and rotate the camera mid-turn | The open side mirrors. A camera-only change leaves world trajectory unchanged. | Input remapping or separate foam clocks |
| Compare early, clean and late pop-ups | The resulting glide differs. Explain one observable cue per attempt. | Score-only timing logic |
| Replay at 30 and 60 render fps | Same ending and final positions within 0.01 board lengths. | Render delta or asynchronous data leaking into simulation |

**Learning payoff.** After a player loses the pocket, show the moment their speed and distance from the breaking section began diverging. Offer one alternative line on the same wave. Only attribute a cause when the trace supports it. Never label simulated performance as real-world readiness.

## Source boundaries

| Reference | What was verified | Project rule |
| --- | --- | --- |
| [surf-js](https://github.com/lalomorales22/surf-js/blob/d54f977a55b07b2afb3138d7815b91cd8721ef67/README.md) | No license declaration found in the reviewed README or a root LICENSE file. | Independently implement the ideas. Do not import code or assets. |
| [Wave Ride](https://github.com/StarKnightt/wave-ride/blob/9b5c3a223c12518b8d75bdd8998a0f7db1a3f8eb/LICENSE) | MIT, 2026 Prasenjit (StarKnightt). | Retain applicable notices for any future reuse. Check reference images separately. |
| [ShoreBreak](https://github.com/cryptomanavan/ShoreBreak/blob/11c8c057db671628ef2dbc308ab9fe0f233f48dc/LICENSE) | MIT, 2026 Christopher Canavan. | Preserve applicable notices and review the [asset inventory](https://github.com/cryptomanavan/ShoreBreak/blob/11c8c057db671628ef2dbc308ab9fe0f233f48dc/ASSETS.md) separately. |

This review adds no third-party source, media or runtime dependencies. Keep original Otter Bay art and sound. Add new findings with a commit permalink, observed behavior, proposed adaptation and a failure test.
