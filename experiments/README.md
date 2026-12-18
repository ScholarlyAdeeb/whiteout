# Visibility model evaluation

[Project overview](../README.md) | [Deployment and API](../docs/README.md)

## Winter ending February 2026

![Whiteout Research page with held-out airport recall, precision and misses](../docs/images/validation.jpg)

At the 200 m threshold the morning estimator caught 296 events and missed 69. It also generated 294 false alarms. This gives 81.1% recall and 50.2% precision. Among the 365 observed events, the raw forecast detected 215. At 1 km the estimator caught 853 of 939 events, with 323 false alarms.

The 90% interval covered 89.7% of held-out observations overall. Coverage fell to 84.5% in the 200-500 m band. These figures describe airport hours. We have no paired highway sensor benchmark yet.

[Morning scores](stitched/morning.json) | [Prior-day scores by station and time](stitched/prior-scores.json) | [Calibration code](../calibrate.py)

## What the numbers mean

Only complete routes can win. Minimise distance below 200 m, breaking ties by earliest arrival. From December to February at 04:00 through 09:59 IST, use the lower of raw forecast and airport-trained median. Other times use raw forecast. Missing values stay unknown. The forest flag and November-February all-hour trend do not rank routes.

Winter is named for its February. METAR reports from Iowa Environmental Mesonet use statute miles converted to metres. 2026 evaluation covers VIDP, VIAR, VIJP and VILK. VICG was incomplete. Airport weather codes FG, BR and HZ/FU proxy fog, mist and haze/smoke. Other includes unclassified weather. Label confidence is precision on calibration dates, suppressed for fewer than 20 predictions. The humidity/PM fallback has no measured confidence.

| Winter 2026 evaluation | Morning ranking | Prior-day median |
|---|---:|---:|
| Airport hours | 2,125 | 8,603 |
| Mean absolute error | 561 m | 720 m |
| Detected below 200 m | 296/365 | 98/644 |
| Detected below 1 km | 853/939 | 1,137/2,051 |
| Range coverage (90% target) | 89.7% | 95.8% |

Samples differ. Neither score measures road performance or two-day forecasts. Morning training uses stitched weather, PM and time. The previous_day1 experiment omits unavailable archived visibility and uses 3 h and 6 h changes in forecast weather. Earlier valid hours can come from different model runs. Live inputs use the latest available forecast. November has only 75 test hours. Absolute error without trends was 754 m.

The morning model fits one median regressor on log visibility. Its range comes from out-of-fold median errors (5 folds grouped by calendar day), calibrated separately in five predicted-visibility bands (<200 m, 200–500 m, 0.5–1 km, 1–2 km, >2 km). A direct 5th-percentile model was dropped: it predicted 0 m for every hour. Held-out band coverage was 85–93%. When the median is under 1 km the lower bound is often near 0 m, because that is where 5% of observations fall. The prior-day model still fits quantile regressors with a global split conformal correction. Correlated hours and winter-to-winter shifts limit coverage. Detailed metrics are in experiments/stitched/morning.json and prior-scores.json. Threshold triples mean hits, false alarms, misses.

## Reproduction and review

Run in a separate checkout. Training overwrites local model files. Download availability and station omissions can change counts. The prior-day scripts tolerate missing weeks. Check counts before comparing. The original train.py --lead 24h baseline requires archived visibility.

    python train.py --lead stitched --year 2026
    python enrich.py
    python calibrate.py 2026
    python prior_data.py 2026
    python fit_prior.py 2026

The [winter workflow](../.github/workflows/winter.yml) is scheduled for March 15. It uploads candidates and compares MAE, dense recall, coverage and data availability against the committed baseline. It does not deploy. Inspect per-site changes, false alarms and interval widths before promotion. Only use trusted joblib files. Update inference.TRUSTED SHA-256 values after review and refresh the UI and scores together.

## Independent roadside scoring

Use measured, quality-checked visibility in metres from a documented stationary road sensor. Remove missing-value sentinels first. Provide one CSV row per sensor per UTC hour, within 15 minutes of the hour. Use ISO timestamps with offsets. Keep a fixed coordinate for each road_id. Required header for prior-day evaluation:

    road_id,source,lat,lon,valid_time,observed_m

Run python road_eval.py observations.csv to retrieve archived prior-day weather at those coordinates. For the morning ranking comparison run python road_eval.py observations.csv --ranked with these additional columns containing archived, co-located forecast inputs:

    forecast_source,issued_at,forecast_time,visibility,temperature_2m,relative_humidity_2m,dew_point_2m,wind_speed_10m,pressure_msl,cloud_cover,pm2_5,pm10

Forecast time must match the rounded UTC hour. Use metres, Celsius, percent, km/h, hPa and micrograms per cubic metre. PM fields may be blank. Keep lead times separate. Verify site, source and issue-time provenance independently. No measured highway dataset is included.

## Local review

Run python review_winter.py after each winter (March 15 recommended). It trains and checks candidates under experiments/review-YEAR without replacing deployed weights. For an offline repeat with cached station files, previous-day archives and enriched.csv, run python review_winter.py --year 2026 --offline. Local runs are manual.
