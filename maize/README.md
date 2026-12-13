# Ubulimi · Zambia white maize research

The Prices page reads report.json. Its national forecast is independent. A monthly report is a snapshot, not a live quote. No market is substituted for Soweto. Market names match WFP exactly. Never pool kilograms, sacks and tins.

## Refresh from repository root on Linux with Python 3.12

```sh
python -m pip install -r maize/requirements.txt
python maize/collect.py
python maize/test_model.py
python maize/train.py
```

For a repeatable offline evaluation skip collection and use the committed CSV and JSON inputs. Review changes to event labels and coverage before publishing the generated files. Refresh is manual. The browser hides expired projections. Report inputs are public and no database credentials are required.

## Provenance

[WFP Zambia](https://data.humdata.org/dataset/wfp-food-prices-for-zambia), [Malawi](https://data.humdata.org/dataset/wfp-food-prices-for-malawi), [DR Congo](https://data.humdata.org/dataset/wfp-food-prices-for-democratic-republic-of-the-congo), [Zimbabwe](https://data.humdata.org/dataset/wfp-food-prices-for-zimbabwe). World Food Programme via HDX, CC BY-IGO. Adapted to monthly medians of actual retail observations only. Local white maize in ZMW. Neighbouring maize grain prices use USD/kg log returns. Composition and exchange rates can affect these indicators.

[Zambia rainfall](https://data.humdata.org/dataset/zmb-rainfall-subnational), CHIRPS via HDX, CC BY. Final first-level administrative rainfall weighted by pixels and summed for complete three-dekad months. National context only.

Events.json includes dated FAO reports and official announcements with URLs. Rule-based NLP reads public FRA and Ministry headline slugs, ZESCO titles and ERB diesel price tables. Dates are report dates, month end for month-only URLs, or effective month for diesel. A missing tag means no detected announcement. Coverage is sparse and does not establish policy duration, price magnitude or causality. A source outage retains prior events. No claim of endorsement.

## Evaluation

Separate models learn one-month log changes. A six-step sequence includes lagged external features, missingness flags, seasonal terms, local changes and binary announcement pulses. An eight-unit LSTM and shallow XGBoost share equal weight on log returns. External data have a one-month lag. Historical vintages are unavailable, so subsequent revisions could affect retrospective scores.

The last 24 valid one-step predictions form a chronological holdout with fixed weights and observed histories updated each month. At least 36 prior training examples required. Compare mean absolute error against persistence and an identical hybrid with event inputs zeroed. No test rows fit the model. Only a series beating both benchmarks with current, continuous prices and recent drivers can produce a separate experimental estimate. These metrics do not validate future accuracy. A feature absent in training, such as the later ZESCO event in this snapshot, cannot establish a learned response.
