# Whiteout engineering guide

[Project overview](../README.md) | [Interface guide](../frontend/README.md) | [Model evaluation](../experiments/README.md)

## Request flow

```mermaid
flowchart TD
    UI[React and Leaflet] --> API[Python API]
    API --> Router{Routing mode}
    Router -->|Local| OSRM[OSRM]
    Router -->|AWS| AWS[Amazon Location Routes]
    OSRM --> Segments[Sample road stretches]
    AWS --> Segments
    Segments --> Weather[Open-Meteo weather and CAMS]
    Weather --> Estimate[Estimate visibility at passage time]
    Estimate --> Rank[Rank complete route and time pairs]
    Rank --> UI
```

The planner reuses one set of route geometries and travel times across all departure slots. It cannot predict how traffic will change if the driver waits. A 15-minute step can produce the same estimate twice because forecasts are hourly.

## Local API

Run [the local build](../README.md#run-locally) and use the address printed by `serve.py`. All endpoints use GET. The local server selects a free loopback port.

| Endpoint | Purpose |
|---|---|
| `/api/health` | Check the process and experimental forest availability. This does not test cloud permissions or the weather provider. |
| `/api/places` | List built-in place suggestions. |
| `/api/route?origin=Delhi&destination=Noida&departure=05%3A00` | Analyse the next 05:00 IST. Add `date=YYYY-MM-DD` for a future departure today or tomorrow. |
| `/api/history?date=palam` | Reproduce the Palam event comparison. A calendar date requests a Delhi airport replay. |

The first route is the top-level object. Additional routes are in `alternatives`. A non-null `best` selects a zero-based route index and departure slot. Add 15 minutes per slot to `start`, expressed as minutes after midnight IST. The `rows` array holds raw metres and `effective` holds the values used in ranking. Each row follows the stretch order in `km`. A null visibility is unknown. A zero is a visibility estimate of zero metres.

## AWS deployment

The SAM template deploys the UI and Python API together on Lambda behind one HTTP API. Boto3 requests car routes from Amazon Location Routes v2 with the function role. No credentials enter the frontend. Edge lengths and times are apportioned by geometry within each road span. Routes involving ferries are skipped. Forecasts still use Open-Meteo and CAMS. Models ship inside the image and are checked against local hashes.

For local SDK tests install dependencies with python -m pip install -r requirements-aws.txt and run python -m unittest. The SDK test uses simulated service responses. To use real routing locally, configure an AWS profile with geo-routes:CalculateRoutes access, set AWS_DEFAULT_REGION to a supported region and WHITEOUT_ROUTER to amazon before starting serve.py. Unset WHITEOUT_ROUTER to restore OSRM.

For a remote build, run `python package_aws.py` in the local checkout. Upload only `.aws-sam/whiteout-source.zip` into your authenticated build environment and extract it into a fresh directory. This is SAM source, not a Lambda ZIP. The script verifies all three model hashes and checks archive integrity. Run the build commands from the extracted directory after checking that Docker and SAM are available.

Deployment requires Docker with Linux containers, AWS SAM CLI, AWS CLI and an authenticated profile. Verify service availability and India routing coverage for the chosen region. Run from the project root in PowerShell.

    aws sts get-caller-identity
    sam validate --lint
    sam build
    sam deploy --guided --resolve-image-repos --stack-name whiteout --capabilities CAPABILITY_IAM --confirm-changeset

Review the changes before confirming. The resulting endpoint is public. Throttling limits traffic but does not cap spend. API Gateway, Lambda, image storage, logs and routing can incur charges. Check the Site stack output, /api/health and a real route before sharing. A healthy process alone does not validate IAM or upstream services. Long journeys may exceed the 28-second Lambda timeout. Remove the stack with sam delete --stack-name whiteout and check retained images and logs.

## Self-host routing

Place an OpenStreetMap extract covering your routes at routing/india.osm.pbf. Allow space for preprocessing, especially with a national extract. Pin the same OSRM image digest for preparation and serving before deployment.

    docker compose --profile prepare run --rm prepare
    docker compose up -d router
    $env:WHITEOUT_OSRM_URL='http://127.0.0.1:5000'
    $env:WHITEOUT_ENV='production'
    python serve.py

Loopback is for a colocated app. For Lambda use a private reachable service address. Configure production tile, geocoding and forecast capacity separately. The development server is local only. Maps and routes use OpenStreetMap contributors. Weather and geocoding use Open-Meteo, particulates use CAMS via Open-Meteo. Check provider licences and quotas before launch.

Weather and air responses are shared per process for 15 minutes on a 0.05 degree grid with up to 1,024 entries. This trades location precision for reuse and can hide local variation. Exact journey responses expire at the next minute. A nearby name is the closest preset within 15 km of the worst sample, otherwise the result uses route kilometres. Passage times are not fog onset or clearance forecasts.

## Timing and diagnosis

Run `python benchmark_route.py Delhi Agra` against an authorised router to time a cold plan, a weather-cache repeat and a plan-cache repeat. Header timing excludes response body transfer. The aggregate includes data transfer and model loading. The weather client shares up to 50 cells per batch, filling spare capacity with alternative routes. Inspect the call list for partial air-quality data or cache expiry.
