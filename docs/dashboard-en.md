# Reolink Direct dashboard cards

[Deutsch](dashboard.md) · [Getting started](english.md)

From v0.20.0 both cards register automatically. Restart Home Assistant after upgrading and refresh the browser. Edit your dashboard and search for **Reolink Direct** under **Add card**.

## Video card

Select **Reolink Direct · Camera**, choose the channel and stream and review the preview. Start with the substream on a phone. Choose **Snapshot** or **Live view**. Title, controls, detection boxes and confidence can be toggled separately. Save the card.

Tap the image or press Enter to enlarge it. Even in compact mode the enlarged view provides controls. Tap again or press Escape to return. Open **Controls** for supported directions, zoom, presets and home. Hold a direction or zoom for up to 1.8 seconds per press. Releasing, cancelling or leaving the control sends a stop. A server timer also requests a stop and retries on failure. A network outage to the camera can prevent delivery. A preset is a separate command to move to a known position.

```yaml
type: custom:reolink-direct-video
entity: camera.example_substream
start: still
title: true
controls: true
marks: true
scores: true
```

Use **Refresh** for a new snapshot. Cyan boxes are local detections for that exact image after exclusion filtering. The optional percentage is the model score. Native camera events are separate class hints. The camera API currently provides no matching native rectangles. Live video has no shared frame clock with detection, so select **Snapshot** for annotations. A detected camera movement, channel change or 60-second expiry invalidates old boxes.

Read access to the selected camera and control permission for PTZ are checked separately. Battery live video requires permission for the guarded feed and follows existing power and reserve rules. Request battery snapshots manually above the configured reserve. Card visibility controls playback, leaving other viewers and the configured continuous stream alone. Use **Retry** after a connection loss.

## Floor plan

1. Open **Rooms**, select a camera, save the floor calibration and run a check.
2. Expand **Display on other floor plans**. Select a NeonPlan 3D plan, NextFloor or a custom plan. Choose the floor and optional target room. A custom plan needs a name, floor and image dimensions.
3. Tap two well-separated points on the target plan. By default A and B represent the top left and top right corners of the measured floor rectangle. Change either pair numerically under **Points and coordinates**.
4. Check the dashed outline, scale and rotation. Enter a third known location under **Test point**. The purple T should land in its expected position. Use an unmirrored plan.
5. Choose object classes and a lifetime longer than your scan interval plus processing time. Save the mapping and copy **Dashboard example** for your actual entity ID.
6. Add **Reolink Direct · Floor plan**. Choose one or more marker sensors for this floor. Use a separate card for another floor. The numeric labels correspond to the detection list.

For a custom floor plan, optionally use a matching image already available under `/local/`. The optional card setting `classes` further limits the display.

```yaml
type: custom:reolink-direct-plan
entities:
  - sensor.example_plan_markers
image: /local/floor.png
classes: [person, dog, cat]
```

### NeonPlan 3D

[Mastershort/neonplan3d v4.3.2](https://github.com/Mastershort/neonplan3d/tree/v4.3.2) was checked against a live installation using its [plan list and building read commands](https://github.com/Mastershort/neonplan3d/blob/v4.3.2/custom_components/neonplan3d/websocket.py). The generated stack pairs the original 3D card with a separate top-down marker view of the same room outlines. The saved building and 3D scene remain unchanged.

```yaml
type: vertical-stack
cards:
  - type: custom:neonplan3d-card
    plan: main
    floor: floor_eg
  - type: custom:reolink-direct-plan
    entities:
      - sensor.example_plan_markers
```

### NextFloor

[therealMRBK/NextFloor v0.39.10](https://github.com/therealMRBK/NextFloor/tree/v0.39.10) was checked against its [building schema](https://github.com/therealMRBK/NextFloor/blob/v0.39.10/custom_components/nextfloor/schema.py) and [plugin API v1](https://github.com/therealMRBK/NextFloor/blob/v0.39.10/docs/plugins.md) with simulated responses in a browser. No live NextFloor installation was available.

The floor card reads `nextfloor/building/get`. To add a marker view inside a mapped room panel, copy [nextfloor.js](../custom_components/reolink_direct/nextfloor.js) to `/config/www/reolink-direct/nextfloor.js`. Add `/local/reolink-direct/nextfloor.js` under **Extensions → Plugins** in NextFloor. Select a target room in the mapping. The optional plugin adds a room section and leaves the 3D figures unchanged.

## Marker attributes and verification

All axes start at the top left and increase rightwards and downwards. `positions[].image_x_pct` and `image_y_pct` describe the bottom centre of the detection in the camera image. `positions[].floor` holds calibrated metres or relative percentages. The separate marker sensor exposes `markers[]` with `type`, `confidence` from 0 to 1, UTC frame receipt `timestamp`, and `x_pct`, `y_pct` relative to the target floor rectangle. Source and mapping attributes include `camera`, zero-based `channel`, `room`, `plan`, `floor`, `room_id`, `bounds`, `width`, `height` and `ttl`. Recover plan X with `bounds[0] + width * x_pct / 100`, and Y with the second origin value and height.

The state counts markers on one channel. Overlapping cameras may show the same person twice. Empty successful scans clear markers immediately. Failed scans set `stale` and show dashed markers until expiry. An uncertain enabled perspective check, changed calibration or invalid position suppresses coordinates. Recheck alignment after building edits. Displaying markers never requests an image.

Run `python -B -m unittest discover -s tests -p test_plan.py` and `node tests/dashboard.cjs /path/to/chromium`. The rotated 200 × 100 example maps (0, 0), (2, 0) and (1, 1) to (50%, 20%), (50%, 60%) and (40%, 40%). Output rounding contributes at most 0.0005 percentage points per axis. Real-world accuracy also depends on calibration and visibility of the bottom of the object.
