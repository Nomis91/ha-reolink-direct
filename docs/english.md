# Reolink Direct · User guide

<a name="storage"></a>
## Storage and recording checks

Select **Camera → Storage and recording checks → Check now**. The two camera sensors show the last known recording end in the main stream and free space in MB across the device. Multiple channels on a recorder share storage. Full media may still support loop recording.

Choose **Continuous** or **Event recording**, set independent limits from 1 to 10,080 minutes and select **Save warning**. Defaults are 15 and 1,440 minutes. Allow for quiet periods on event cameras. Use the local **Recording overdue** problem sensor switching to `on` to trigger notifications. A successful empty search covering the limit with confirmed storage also raises the warning. Missing permissions, unsupported queries and failures leave the affected values unknown.

Warnings default to off. Cameras without batteries check every one to five minutes. Battery cameras check every 15 minutes with warnings enabled and only on demand otherwise. Allow up to one check interval for a warning. Searches cover at least an hour or the active limit if longer. An empty initial search is extended to 24 hours. The last recording remains unknown without a confirmed timestamp. A disabled warning is unknown.

<a name="masks"></a>
## Local image masks

Open **Camera → Local image masks → Load preview**. Drag a rectangle or enter left, top, right and bottom as percentages from the top left and select **Add area**. Use up to 16 rectangles per camera. Select **Save masks** and reload the preview to verify. Use **Remove** and save again to delete a mask. Existing areas stay covered in draft previews until saved.

Home Assistant blacks out the pixels before sending snapshots to the panel, synchronized wall, dashboard video card and camera still-image endpoint. If masking fails the frame is withheld. The video card switches to stills. Original streams including RTSP and the HA player, recordings, cloud clips and the Reolink app remain unmasked. Restrict access separately. Previously delivered images in other browsers cannot be recalled.

Masks follow image coordinates. Check them after zooming, panning or changing the crop. Detection and location data remain active. Use exclusion areas under **Detection** to suppress local matches.

## Recordings and synchronized view

[Calendar, playback offsets, event groups and camera automation](archive-upgrade.md#english)

**SD index** marks camera event times. Cameras without that capability use **Recording flag** markers at the file start. These flags describe the entire clip. Scheduled recordings alone never imply motion. Timeouts and query failures are shown separately. Recent local observations supplement camera metadata.

Without a detailed index, **HA history** adds transitions to detected for the channel's motion, person, animal and vehicle sensors. The timestamp is when Home Assistant saw the change. These markers survive restarts for the recorder retention period. Excluded sensors, purged records and offline periods leave gaps. Combined person sensors require a confirmed camera event. No separate database is created.

Open **General → Camera overview → Recordings & synchronized view** as an administrator. Select cameras before starting. Frequent capture can wake battery cameras.

On phones, the source and start time each have their own row. Tap **Cameras** to expand or collapse the list. The count shows how many cameras are selected. Collapsing the list keeps your selection and playback unchanged.

- **Live snapshots** – The browser requests frames in parallel every 2, 5, 10 or 30 seconds. Set a delay of at least one interval for slower cameras. Timestamps reflect reception in Home Assistant. Pause continues buffering up to 60 seconds in memory. Stop or leave the view to clear the buffer. Missing or stale frames are hidden.
- **Camera / SD card** – Select a browser-local start time and search the following hour for up to 500 recordings per camera. Choose a clip from any tile to move all cameras together. Play, pause, scrub or advance by section at speeds from 0.25× to 8×. Keep camera clocks aligned. Select one camera with a supported audio track for sound. Playback requires Baichuan recording support and a compatible browser codec.
- **Video buffer** – Choose 5, 10 or 15 seconds per camera, limited to 6 MiB per clip. Try Fluent first, then Clear if only the main stream is recorded.
- **Cloud** – Download a clip from the [Reolink Cloud Library](https://cloud.reolink.com/user/cloud-library/). Choose it under its camera, check the start time and search a window containing that clip. It replaces that camera’s SD recording until removed. Files stay in this browser. Sign-in and download take place at Reolink. The integration does not automatically sync the cloud account.

## Entity sources

**Camera** identifies camera events, streams and settings. **Local** means Home Assistant processes the value. **Camera + local** means either source can trigger the person sensor. **Wyoming** marks keyword detection. The speech server determines whether transcription runs locally or in the cloud. The integration currently performs no direct cloud inference. Custom entity names take precedence.

Use the `calculation_source` attribute in automations (`camera`, `local`, `combined` or `wyoming`). On combined person sensors, `active_source` indicates which source is detecting a person right now. It reads `combined` when both agree on presence and is empty when neither reports a person.

[Project home](../README.md) · [German installation guide](installation.md) · [Report an issue](https://github.com/Nomis91/ha-reolink-direct/issues)

Reolink Direct is a community integration for Home Assistant. It connects to cameras over your local network using Baichuan. Controls depend on the features and values reported by the camera, its firmware, the channel and your account permissions.

## Context help

Choose **?** next to a setting to read its explanation locally. Follow the link for the matching section in the [control reference](help.md). Close with Escape to return to the control.

## Install and connect

1. Open HACS, choose **Custom repositories**, paste the repository URL below and choose **Integration**. Download Reolink Direct and restart Home Assistant. For manual installation, copy the complete `custom_components/reolink_direct` directory into `/config/custom_components/` and restart.
2. Go to **Settings → Devices & services → Add integration → Reolink Direct**. Wake a battery camera in the Reolink app if necessary. Select a discovered device or enter its local IPv4 address and UID. Rows marked ✓ are already configured.
3. Sign in with a local camera account. Leave transport on Automatic first. You can reuse credentials from an existing entry. The wizard checks the device UID before creating the entry.
4. Open **Reolink Direct** in the sidebar as an administrator. Select your camera and channel. Follow the four setup steps, saving changes in each tab. **Later** pauses the guide. **Finish** ends it for that channel. **Start wizard** reopens it.
5. Check a snapshot. Walk across the camera view and check that motion turns on and returns to off. Live video and direct audio analysis require an accessible RTSP stream.

```text
https://github.com/Nomis91/ha-reolink-direct
```

## Navigate the panel

Open **General → Camera overview**. Tap an image to open its Home Assistant live view. **Open** takes you to the controls. The timestamp shows when the panel received the analyzed frame. Local detection supplies boxes and counts. Camera events can also appear without a position.

The expanded overview reads filtered channels sequentially. Each camera waits at least 30 seconds after each check, or 120 seconds on battery models. Snapshots can wake battery cameras. Collapse or leave the overview to pause refreshes. Battery video requires an active continuous feed under the selected power and battery limits.

The camera selector sits above the tabs. Switching cameras keeps the current topic open. On small screens, **Wizard** opens setup. When you change a camera setting, **Apply** appears in the highlighted row. Local audio analysis has a separate **Save audio settings** button.

Under **General**, choose **Topics** for one camera with multiple topics, or **Cameras** to compare one topic across channels. Choose a startup camera, startup topic and sort order. The default resumes the saved setup step. Mark favorite cameras with the star in **Camera overview** to put them first. Search names, models or saved room names. Filter by favorites, incomplete setup or missing calibration. **Clear filters** shows every loaded channel.

These preferences are saved per Home Assistant profile in the current browser. **Reset view** clears layout choices and favorites. A reload loses unsaved edits. When switching cameras, cancel the prompt to keep your drafts. The panel follows the profile language and theme. Unsupported languages fall back to English.

| Tab | How to use it |
| --- | --- |
| Camera | Review optics, lights, recording, notifications and maintenance. Apply individual values. Camera changes also affect other clients. Expand **Main stream** or **Substream** to adjust supported frame and bit rates. Changes can interrupt video. |
| Detection | Adjust supported AI controls and the local snapshot interval. Zero disables automatic snapshots. |
| Audio | Choose a source with sound, configure detection and save. This reloads the device and affects its channels. |
| Rooms (Room calibration) | Select **Load camera image** in **Camera image and floor area**. Verify the lens and floor points, save and scan. |

In **Camera** and **Detection**, a search box appears when the tab has at least four controls. Search by group or setting. Clear the query or press Escape to restore the previous section layout. Filtering leaves edits in place.

## Sign in again

After changing a camera password, open the Home Assistant reauthentication notification. Enter the local camera username and current password. Reolink Direct verifies the login and camera UID, then updates and reloads the same entry with its settings and entities intact.

## Dashboard cards

Add **Reolink Direct · Camera** or **Reolink Direct · Floor plan** to a dashboard. See the [video, PTZ and floor plan guide](dashboard-en.md) for the setup, YAML examples and supported NextFloor and NeonPlan versions.

## Camera perspective

Under **Rooms**, load a well-lit image with fixed edges across the frame. Check the four floor corners, enable **Camera perspective → Check perspective locally** and save. Confirm replacement of any existing calibration. The check reuses main-stream snapshots and stores only sparse visual features and available zoom, pan, tilt and aspect readings. Selecting a new reference is valid for 30 minutes. This adds no camera wake-ups.

The per-channel **Camera perspective** diagnostic sensor reports `matching`, `check_required` after three consistent changes, or `unknown` when disabled or uncertain. Check its `monitoring` attribute. Darkness, occlusion or a totally different view can leave too few landmarks. Use **Review floor corners** to inspect the calibration. If you intended to move the camera, load a fresh frame, adjust the corners and lens, select **Use this image as the new reference** and confirm. Returning to the original view clears a warning after two matches.

The object positions sensor exposes `perspective_enabled`, `perspective_status` and `floor_position_reliable`. For location-dependent automations require the latter to be true. Both the analysed image and the latest view must match the same calibration. Image coordinates remain available independently.

## Virtual line

1. Open **Detection → Virtual line → Load camera image**. Tap two endpoints or enter X and Y as percentages from the top left. One line is available per channel. Room calibration is optional.
2. Name the line and sides A and B. Check the arrows, use **Swap sides** if necessary, select object classes, enable **Report crossings** and save.
3. Set a nonzero automatic scan interval under **Detection** if desired. Compare the effective and measured intervals with the expected crossing time. Enabling the line leaves the scan rate and stream settings unchanged.

The tracker uses the bottom centre of local detections after exclusion filtering. A crossing must pass through the drawn segment and leave the tolerance band on the opposite side. Ambiguous matches, large jumps, missing detections and failed captures break the track. The maximum gap is 1–60 seconds, initially 30. Increasing the limit cannot recover fast movements between frames. Review the line after zooming or moving the camera.

Listen for `reolink_direct_line_crossed` in **Developer tools → Events**. Each confirmed crossing emits one event after analysis. Filter by `entry_id` or `camera` (entry title), numeric `channel`, `line`, `direction` and `object_class`. The payload also includes `from_side`, `to_side` and `timestamp` (frame receipt in UTC). Copy the [A to B](erkennung.md#von-a-nach-b) and [B to A](erkennung.md#von-b-nach-a) automation examples separately. Replace the camera, channel and line with the exact values from your event. The direction codes `a_to_b` and `b_to_a` are language independent.

## Event history

Open **Detection → Event history**. Filter by source or class. **Person** includes both local counts and sensor state changes. The newest entries appear first. The panel reads up to 200 entries per channel from memory every five seconds while visible. It does not wake cameras.

A camera event can come from Baichuan, a webhook, a poll or the recording index. Local checks report count changes and presence confirmations. For example, when a camera pulse expires, a fresh local confirmation can keep the person sensor active. **Hold expired** explains the timer. **Data gap** and **Unknown** are not all-clear signals. Repeated failures and unchanged automatic counts can be grouped.

**Clear history** requires confirmation and only clears the selected channel. It leaves sensor states and Home Assistant's recorder untouched. Reloading the integration or restarting Home Assistant clears this in-memory history. It stores no images or audio. Preview and load tests do not create detection events.

## Exclusion areas

1. In **Camera → Camera preview**, choose both sources or local analysis. Load a frame and expand **Exclusion areas**. No floor plan is required.
2. Choose **Add area**, give it a name and optionally expand **Object classes**. For a TV, uncheck **All classes** and select **Person** only.
3. Tap at least three corners in order. Edges must not cross. Each channel supports 16 areas with up to 32 vertices each. Select a numbered point to move or remove it, or enter percentages from the top left and choose **Place point**.
4. **Preview test** marks the original bottom centre of each detection box. A check mark means counted and a cross means excluded. Boundaries are included. Any matching enabled area excludes a detection. Toggle **Enabled** to compare the same image. Automatic preview refresh pauses while editing.
5. Choose **Save areas** to apply the rules at the next local analysis. Previous sensor values stay in place until then. **Discard changes** restores the saved version.

Rules exclude local counts, positions, floor plan markers and local alarm confirmations. They neither hide image content nor suppress native camera events. Areas use relative coordinates, so a change in resolution with the same framing is fine. Check the warning after aspect ratio changes or changes to available zoom or PTZ readings. Always check manually after moving or cropping the camera, especially if position data is unavailable. Save again after reviewing the areas.

## Home and yard

Enable analysis in **Audio**, select individual sounds under **Home and yard** and save. Each selected class adds one binary sensor per channel with a five-second hold. Choices include dog barking, cat meowing, baby crying, footsteps, doorbell, knocking, shattering, vehicle horn, engine starting and smoke alarm sounds. All start disabled. Start with a score of 35 and increase it to reduce false alerts. This score is not a calibrated probability. Nearby meows suppress baby cries for two seconds. Shattering also includes breaking dishes. Never rely on this feature as a smoke alarm.

The first use downloads a [pinned YAMNet graph](https://huggingface.co/mydubber-org/yamnet-onnx) (16 MB, Apache 2.0). The integration verifies SHA-256 before inference. NumPy runs locally on overlapping audio windows from the existing stream. Audio stays in RAM for this feature. Word recognition is separate. Battery limits remain in effect. The level chart reports model errors and loading. Failed downloads retry after one minute.

## Camera microphone without RTSP

For battery cameras, built-in microphone analysis follows the continuous video power mode and reserve. Enable analysis and save. The level chart reports pauses and analysis resumes with video. An external audio source and manual playback operate independently.

In **Audio**, select **Listen live** to use the local Baichuan microphone on supported cameras. Stop listening when done. To feed the detectors, select the built-in microphone, enable audio analysis and save. Continuous analysis keeps a battery camera awake. The two functions share a single camera connection. External analysis sources remain separate.

## Audio level chart

Open **Audio** with analysis enabled. Bars show the highest 100 ms RMS value each second for one minute. Gaps mean missing samples. Compare quiet periods and calls, then adjust the dashed threshold and save. Levels are digital dBFS, with 0 at full scale. The chart uses the existing source and opens no extra stream.

## Detected objects

Each camera channel provides a **Detected objects** sensor. Scheduled or manual checks produce a summary such as **2 × Person, 1 × Dog** in the system language. An empty frame shows **No objects**. Missing or expired results are unavailable. Use `people` for the person count, `total` for all detections and `counts` for the full mapping by class, even when the displayed text is shortened.

## Camera events and local analysis

On direct battery connections the Person sensor accepts immediate camera alarms and positive local scans while automatic checks are enabled. A positive scan lasts up to the greater of 120 seconds and the configured interval plus 45 seconds. A new scan replaces it. Transient snapshot failures are retried once within the 35-second deadline. A missed automatic snapshot preserves the previous result until its original expiry. Analysis errors, failed manual checks and disabling checks remove local confirmation. Use `camera_event` for the native alarm and `local_presence` for the local confirmation. The source is `local_image` when only the image confirms a person.

Select **Both sources**, **Camera detection** or **Local image analysis** in Camera preview. Camera reports are the last known channel events. They may refer to a different moment and have no coordinates. Local analysis uses all 80 COCO classes on the displayed frame. Compare sources separately. Only the local model draws boxes.

Under **Detection → Detection status and performance**, refresh the last reported AI state and timings without loading a new frame. Snapshot, model wait, local analysis and total are in milliseconds. The mean includes successful analyses within the last 30 checks per channel. Model confidence is separate from processing speed. The person count sensor keeps its numeric meaning. Automated and manual checks provide the attributes `local_objects` (for example `dog`, `person` and `chair`) and `local_performance`. Existing room selections remain scoped to supported classes.

## Camera preview

**Pink in the frame** shows the last active camera reports. In **Both sources**, pink dashed boxes mark local candidates of a reported class. They are estimates: when multiple people appear, the reported event cannot identify which one triggered it. Confidence is from the local model only. Camera-only mode shows a banner without estimated coordinates. Toggle markers to hide the banner.

Expand **Camera → Camera preview** to load a snapshot and mark people in cyan and other supported objects in yellow. Toggle markers to compare the same frame. The percentage is model confidence. Refresh once or request another image five seconds after each completed check. Repeated snapshots may wake a battery camera. Collapse the panel or change channels or topics to stop. The preview does not require RTSP and does not publish sensor events.

## Detection recipes

**People.** A native person event is a signal from the camera. For a count, press the people check button and inspect the local count sensor. The first run downloads the model. Start with a 60-second interval for a mains-powered camera or 300 seconds for a battery device. Frequent snapshots can wake the camera. Brief visits between snapshots may be missed. [Timing and model details in German](erkennung.md)

**Audio.** Enable analysis, select a stream with sound, check the live level and test one detector at a time. If the camera has no audio stream, select a compatible camera in the same room. The selected microphone supplies all audio detectors. Noise and loud calls use levels. Sirens require repeated pitch changes. For keywords, select a Wyoming speech service and the spoken language. Only keyword recognition sends audio clips of up to seven seconds to that service. Test a target word and a similar word. Detection may miss events or produce false alarms. [Thresholds and privacy in German](audio.md)

**Floor planner.** Open **General → Floor planner** to draw rooms, place calibrated camera areas and follow people, animals and objects across cameras. See the [two-camera example](planner.md#en).

**Room.** Choose a visible rectangular floor area. Load a frame and check the proposed corners or select four corners clockwise. Use relative coordinates for percentages, or enter measured width and depth for metres. Check lens profile, height and tilt before accepting estimates. Add named zones, save and test with a person standing on each boundary. After a pan, zoom or change in mounting position, recalibrate. Display the floor plan image in a picture-entity card. [Detailed calibration in German](raum.md)

## Troubleshoot and update

- **No discovery:** Check the local IP address and UID. Enter them manually across VLANs. Verify that Home Assistant can reach the camera and the camera can reach the internal webhook URL.
- **Missing controls:** Check account permissions, firmware and channel. A camera may supply events without a writable sensitivity slider.
- **No video or audio:** Check RTSP and the selected stream. A working snapshot alone does not provide audio.
- **Connection changed:** Use **Reconfigure** on the integration entry to update credentials, address or transport.
- **Updating:** Back up first. Install the release in HACS, restart Home Assistant and reload the panel. Check **General → System information**. Remove entries before uninstalling. Device settings persist on the camera.

When reporting an issue, include the model, firmware, Home Assistant and integration versions, and steps to reproduce. Remove passwords, UIDs, private addresses, webhook URLs, images and audio from reports.

## Object positions

Each camera channel provides an **Object positions** sensor. Its state counts all local detections. Read its `positions` attribute in any dashboard. Each hit has a stable class key (`type`), a `confidence` between 0 and 1 and bottom-centre coordinates `image_x_pct` and `image_y_pct` measured from the top left. Inside a calibrated area, `floor` adds `x`, `y` and `zones` in the sensor’s `coordinate_unit` (m or %). Otherwise `floor` is null. The floor plan display filter does not restrict this list. Results expire with the local scan. The list is excluded from recorder history. See the [Markdown card example](raum.md#objektpositionen-in-anderen-dashboards).

## Image recognition tests

Local detection checks a second colour order even after finding a person. It can recheck one uncertain region using the same snapshot. This takes additional CPU time. The [offline image tests](erkennung.md#bildtests-wiederholen) use the integration’s YOLOX weights and 18 synthetic scenes with annotated targets at three resolutions. Set `YOLOX_TEST_MODEL` to a local copy of the pinned ONNX file. With NumPy and Pillow installed, run `python -B -m unittest discover -s tests -p test_camera_frames.py -v`. The suite reports missed targets and fails on unmatched people. Optional local scenes can be supplied through `REOLINK_TEST_SCENES`.

The detector checks for duplicate torso boxes and can use the detail crop to verify small people against the original image. Automatic checks use the main snapshot. Tiny thumbnails can lose distant people even after enlargement.

For a separate report, run `python -B tests/test_camera_frames.py ../frames/indoor.json ../frames/outdoor.json` with labelled sheets outside the repository. The report lists matches, extra people and false alarms in empty scenes at original width, 640, 320 and 160 pixels. Small, medium and large refer to visible height below 20%, from 20% to below 50%, and at least 50% of the frame. These groups describe apparent size. Occlusion can make a nearby person look small.

## Camera timing statistics

Open Detection, expand Detection status and performance, then refresh. The rolling windows cover 30 snapshot operations and 30 local checks per channel since loading. Channel wait measures contention with other requests. Transfer includes retries. Model wait includes loading and queueing. Total ends when inference completes. Failed requests are listed separately. P95 uses nearest rank. The main stream test decodes two new keyframes using the Home Assistant dashboard stream.

## Camera load test

Open **General → Camera load test**. Select **Active checks only** or **Select all**, then confirm **Start load test**. Even paused cameras may wake up. Three rounds use up to eight concurrent snapshots and local inference. The test stops after 15 minutes. Pending captures and analyses may finish after cancellation.

The suggested interval uses the greater of the slowest round and the sum of peak analysis times per camera. It adds 20% headroom and ten seconds, rounded up to ten-second steps. Battery cameras get at least 60 seconds. Only complete results yield suggestions. Apply them individually under **Detection** if desired. Results remain in memory until the next test or restart.

### Adaptive buffering and events

In **Live snapshots**, choose cameras and a capture interval. Enable **Adjust delay automatically** to use the selected delay as a maximum (0, 5, 10, 20 or 30 seconds). Otherwise the delay is fixed. Restart the view after changing a setting. The shared clock adjusts gradually based on the capture interval and the longest of the last five successful requests per camera. Other tiles keep updating while a slow camera responds.

- **Fetch** measures the browser round trip for the displayed frame. When the frame is missing, the tile shows the last successful fetch time.
- **Frame age** starts when Home Assistant receives the frame and keeps increasing during a pause. The offset next to the tile timestamp is relative to the shared playback clock.
- **Frame spread** is the difference between the oldest and newest visible frames. It appears when at least two frames are visible. These are reception times. Internal camera delays and differences between system clocks can affect the measurements.

In **Recordings**, select a start time and **Search 1 hour**. Under **Events**, each selected camera has a track on the same time scale. Filter by camera, type (motion, person, animal or vehicle) and source (SD index, recording flag, HA history, camera or local analysis). Filters only change the results shown. All selected cameras stay synchronized.

Choose **0, 2 or 4 seconds of pre-roll** and tap a track to open the nearest marker on all cameras. Keyboard activation opens the first marker on the track. Use the list to select individual events, including simultaneous ones. The start of the search window or a file boundary may shorten pre-roll. Press **Play** to begin playback.

Solid areas indicate recordings, stripes indicate recording gaps and yellow ticks mark events. **No event data** means that event information is missing. Video may still be available. Coverage is uncertain outside the returned files if a search failed or results were truncated. Recording flags point to the start of the file. The SD index depends on the model. The local log holds up to 200 entries per channel since startup. The view shows up to 500 events per channel.

**General → Camera overview → Connection status** shows the last successful contact, failure stage and next known attempt in your browser’s local time. If no cameras load, the status opens automatically. **Refresh status** reads cached data without waking the camera. Reload the page after recovery if the camera selector is still missing.

After a temporary startup failure, an Argus retries once after 18 seconds. Home Assistant schedules further attempts. When the exact time is unavailable, the panel indicates that Home Assistant manages the retry. During operation, the standalone Argus 3 Pro event query backs off to 20, 40, 80 and at most 120 seconds after failures. Success restores the normal 10-second interval.

A local router tracker (`device_tracker` returning to `home` with an `ip` attribute matching the configured camera IP) can advance one pending attempt per outage. Without a matching tracker, scheduled attempts still run. Sleep alone does not trigger an extra attempt. For a login error, update the local camera credentials through the Home Assistant notification.
