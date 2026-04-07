# HFP Working Interview Form

A standalone, staff-facing mini-project for quick working-interview evaluations.

This is intentionally not connected to the HFP Admin Console, Firebase, or the Employee Profile Spine yet. It keeps a clean JSON payload so it can be wired in later.

## What It Captures

- Candidate name, date, evaluator, and shift
- Station observed: server, expo, kitchen, bar
- Station scores across pace, communication, pressure, awareness, guest/team read, and clean work
- Personality scores across coachability, effort, awareness, social intelligence, hospitality warmth, and composure
- Quick flags and positive standouts
- Short manager-facing notes
- Full-shift decision, confidence, and hiring recommendation

## Data Shape

The app builds this top-level payload:

```json
{
  "schemaVersion": "hfp.workingInterview.v1",
  "source": "hfp_working_interview_form",
  "spineStatus": "standalone_pending_firebase_bridge",
  "candidate": {},
  "evaluator": {},
  "workingInterview": {}
}
```

The payload can be copied from the form or downloaded as JSON.

## Local Behavior

- Drafts save automatically to browser `localStorage`
- `Save Local Record` stores each completed evaluation in a local on-device list
- `Export All Local Records` downloads a JSON backup of all local records on that browser/device
- Nothing leaves the device
- No install step or dependency manager is required
- A service worker caches the app shell when hosted over HTTPS, such as GitHub Pages

## Run

Open `index.html` in a browser, or double-click `start.command` on macOS.

## Fast GitHub Pages Deploy

1. Create a new empty GitHub repo.
2. Push this folder as the repo root.
3. In GitHub, open `Settings -> Pages`.
4. Set `Source` to `Deploy from a branch`.
5. Select branch `main` and folder `/ (root)`.
6. Open the published Pages URL on the iPad.
7. Optional on iPad: use Safari `Share -> Add to Home Screen`.

## Today Mode

If Firebase is not wired yet, use the local buttons:

- Use `Save Local Record` after each candidate evaluation
- Use `Export All Local Records` before closing the iPad session
- Keep the same browser/device if you need the local record count to persist
