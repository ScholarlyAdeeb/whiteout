# Whiteout interface

[Overview](../README.md) | [API reference](../docs/README.md) | [Validation](../experiments/README.md)

The React app uses TypeScript, Vite and Leaflet. The Python server delivers the production build and handles requests on the same origin.

## A first trip on mobile

<img align="right" width="240" alt="Delhi to Noida on a 390-pixel screen, with two routes and the recommended departure" src="../docs/images/mobile.jpg">

Open **Plan a journey**. Type a city, paste latitude and longitude, or select a road on the map. Both endpoints start blank. Without a date the planner chooses the next occurrence of the start time in IST.

The screenshot shows a saved Delhi to Noida example. The two routes differ in length and arrival time. Both show zero kilometres below 200 m, so the earlier arrival wins. A warning below 1 km can still appear because it uses a different threshold.

**Visibility** shows the values used for ranking. Toggle the raw forecast to compare the original weather data. Red means below 200 m, orange means 200 to under 1,000 m, dark segments mean at least 1 km and grey marks missing data.

**Cause** shows fog, mist, smog or other. A smog label indicates a possible haze or smoke pattern. **Air quality** shows forecast PM2.5 concentrations separately.

Select a coloured stretch to inspect its expected passage time. Move the departure slider to compare the same stretch later in the morning. The arrival estimate reuses the initial travel duration.

<br clear="right">

## Build and test

From this directory, run the following in PowerShell after installing the [Python dependencies](../README.md#run-locally).

```powershell
npm.cmd ci
npm.cmd run lint
npm.cmd run build
Set-Location ..
python serve.py
```

Rebuild after changing the frontend. The local server reads `frontend/dist`. The Vite development server alone does not provide the Python API.

### Browser checks and screenshots

Run from the repository root. The browser check prefers a local `.weather-cache/ui-check.json` response. Without that file it requests a real Delhi to Noida journey. Live responses can vary, and upstream services must be reachable. Cached inputs are rescored with the current morning model.

```powershell
python -m pip install playwright Pillow
python -m playwright install chromium
$env:DOC_SHOTS = "1"
python check_ui.py
Remove-Item Env:DOC_SHOTS
```

With screenshot mode enabled the check writes five JPEGs to [docs/images](../docs/images). It also checks for horizontal overflow at 320, 390 and 1440 pixels. The landing-page corridor is illustrative. The research replay uses a fixed historical case.

## Where to make changes

| File | Responsibility |
|---|---|
| [App.tsx](src/App.tsx) | Navigation, theme and journey state |
| [Journey.tsx](src/Journey.tsx) | Planner, comparison, route map and departure controls |
| [journey.css](src/journey.css) | Responsive planner layout |
| [LandingScreen.tsx](src/screens/LandingScreen.tsx) | Introductory simulation and journey form |
| [ResearchScreen.tsx](src/screens/ResearchScreen.tsx) | Airport replay and evaluation |
