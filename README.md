# Whiteout

**Would leaving 45 minutes later mean fewer kilometres in dense fog?**

Whiteout helps drivers in India compare routes and departure times before a winter journey. It estimates visibility where you expect to be at each hour, then recommends the trip with the shortest distance below 200 metres of visibility.

[Run locally](#run-locally) · [Interface guide](frontend/README.md) · [AWS and API](docs/README.md) · [Model results](experiments/README.md)

![Interactive Delhi to Chandigarh demonstration with a route map and departure slider](docs/images/preview.jpg)

*The Delhi–Chandigarh simulation uses illustrative values. Choose your own endpoints in the planner for a forecast.*

## Try a journey

1. Enter an origin and destination in India, or drop pins on the map. Choose a start time in IST.
2. Compare 97 departures at 15-minute intervals over 24 hours. Each stretch covers up to 5 km. Select a stretch to inspect its estimated visibility, likely cause and particulate levels.
3. Select the recommendation to see the chosen route and departure. Ties favour earlier arrival. If every trip has missing visibility data, Whiteout withholds the recommendation.

![Visibility timeline and selected road stretch in the Delhi to Noida example](docs/images/planner.jpg)

*Captured from a saved Delhi–Noida forecast with the current morning model. The slider changes the departure time.*

## Why visibility needs a second look

At 04:00 IST on 4 January 2025, an archived forecast estimated **24,140 m** of visibility at Delhi's Palam Airport. The station reported **0 m**. The Research page lets you replay that morning hour by hour.

![Palam airport historical replay comparing forecast and observed visibility](docs/images/replay.jpg)

Across 2,125 held-out winter morning reports from four airports, Whiteout detected **296 of 365** hours below 200 m, compared with **215** for the raw forecast. It also issued **294 false alarms**. The [evaluation guide](experiments/README.md) documents the trade-off and the separate prior-day experiment.

> **For pre-trip planning only.** Airport results do not establish highway accuracy. Local fog can be missed. Check official road warnings and conditions before travelling.

## Run with AWS SAM

Start Docker Desktop with Linux containers and install the AWS SAM CLI. From the repository root, run these PowerShell commands.

```powershell
sam build --region ap-south-1
sam local start-api --region ap-south-1 --env-vars sam-local.json
```

Open [the planner](http://127.0.0.1:3000/#planner). Check [model health](http://127.0.0.1:3000/api/health), then try Delhi to Noida at 04:30 IST. The local override uses OSRM for development and needs no AWS credentials. Internet access is required for live routing and forecasts. Rebuild after changing the source. The cloud template retains Amazon Location.

Use the slider or the 15-minute controls. The 97 choices include the start time and the same time next day. Adjacent choices can share hourly forecasts. Outside winter morning model coverage, ranking uses raw visibility. A later departure can change the available model coverage as well as the weather.

## Run locally

Use Python 3.12 or later and Node.js 22.12 or later. From the repository root in PowerShell, run the following commands.

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-aws.txt
Set-Location frontend
npm.cmd ci
npm.cmd run build
Set-Location ..
python serve.py
```

The server opens a browser on a local port. The trained models are included. No AWS login is needed for the default local setup. Live analysis needs internet access for routing and weather. The public OSRM server is for development only.

## How AWS fits

The [SAM template](template.yaml) connects API Gateway to a Lambda container serving both React and Python. Amazon Location supplies route geometry and travel times in AWS mode. A local integration test exercises the API using simulated AWS responses. A live AWS deployment remains unverified.

| Task | Starting point |
|---|---|
| Build the UI and reproduce screenshots | [Frontend README](frontend/README.md) |
| Configure AWS, self-host OSRM or inspect API responses | [Engineering guide](docs/README.md) |
| Reproduce training or score roadside observations | [Model evaluation](experiments/README.md) |
| Run the backend tests | `python -m unittest` from the project root |

## Data and credits

Routing uses [OSRM](https://project-osrm.org/) or [Amazon Location](https://aws.amazon.com/location/). Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Weather, geocoding and CAMS air quality come through [Open-Meteo](https://open-meteo.com/). Airport validation uses [Iowa Environmental Mesonet](https://mesonet.agron.iastate.edu/) reports. The Palam case study uses IMD observations. Interface concepts were explored in Google Stitch.
