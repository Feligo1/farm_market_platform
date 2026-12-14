# Ubulimi · Zambia maize outlook

Open Prices → Price forecast and choose White maize. The main view loads outlook.json from main with a same-site fallback and refuses stale monthly forecasts. Local estimates are retail kwacha per kilogram. The 50 kg view is a linear conversion. It is neither a buying offer nor an FRA quote. National 20-litre tin data remain independent. Soweto requires its own series.

## Refresh and reproduce
Use Python 3.12 on Linux from repository root.

```sh
python -m pip install -r maize/requirements.txt
python maize/test_model.py
python maize/refresh.py
```

To reproduce from cached data run python maize/outlook.py. The historical WFP-only study in train.py is retained for reference. The operating model uses its feature and model functions. The updater preserves historical records during network failures. Empty or incomplete histories can prevent estimates. The report is dated in Lusaka time.

## Data
- [FEWS NET](https://fdw.fews.net/api/marketpricefacts/?country_code=ZM&cpcv2=R01122AC&format=json&start_date=2025-01-01) via CSO Zambia. Collected, public, published white maize retail observations only. Separate series by market. History since 2005 where available.
- World Food Programme via HDX, CC BY-IGO. [Zambia](https://data.humdata.org/dataset/wfp-food-prices-for-zambia) retained separately. [Malawi](https://data.humdata.org/dataset/wfp-food-prices-for-malawi), [DR Congo](https://data.humdata.org/dataset/wfp-food-prices-for-democratic-republic-of-the-congo) and [Zimbabwe](https://data.humdata.org/dataset/wfp-food-prices-for-zimbabwe) monthly median actual maize retail prices in USD/kg. Exchange rates and market mix affect these series.
- [CHIRPS rainfall via HDX](https://data.humdata.org/dataset/zmb-rainfall-subnational), CC BY. Monthly total of national rainfall weighted by pixel counts, final three-dekad months only.
- Events link to source notices in events.json. Rule-based NLP on FRA and Ministry headline slugs, dated articles, ZESCO headlines and ERB diesel tables. Supplemented by dated reports including FAO and ZNBC. Dates are report dates, month end for month-only articles or effective month for diesel. Coverage is partial. Tags indicate detected events, not duration or causal impact. No claim of endorsement.
- [Maize Fields](https://commons.wikimedia.org/wiki/File:Maize_Fields.jpg), Chisamba, Vickileigh1981, CC BY-SA 4.0, displayed as a cropped background.

## Model and limitations

The pooled model learns direct log changes for leads 1–4 months. Each six-month window contains local monthly changes, seasonal terms, a market indicator, lead time, regional price changes, rainfall, missingness flags and binary announcement tags. External numeric inputs lag one month. Missing numeric features are zero-filled with explicit masks. Missing local observations break a window. Data releases can be revised. Vintage histories were unavailable.

An eight-unit LSTM and XGBoost share equal weight. A second fit masks event tags. Training targets stop 30 months before the latest observation. Validation origins start at the cutoff. For each market and lead, use at least 12 test pairs and select the lowest mean absolute error. Retain the last price unless error falls by at least 2%. Require recent events for the event model. Refit on complete historical pairs before estimating. These selection scores are not independent accuracy guarantees. The shaded range adds and subtracts the 80th percentile of absolute historical errors, floored at zero. It is not a calibrated confidence interval.

Only local prices at most two months old qualify. Newer reports shown for context cannot affect earlier forecast origins. Forecasts expire monthly. Model tests and publication do not send users trade instructions.

## Additional coverage
The same training pipeline pools retail white maize, breakfast and roller meal and historic dry beans, shelled groundnuts and local rice with product indicators. See extended.py for FEWS NET meal and regional price retrieval. Preserve the original dates and currency series. Use the last observed dates on each market before comparing products. Archived forecasts in vintages.json are separate from retrospective testing. Input removal shows model sensitivity only. Demand requires independently entered monthly buyer volumes.

The scheduled workflow checks admin refresh requests every six hours. Controls apply to the next training run. Run PYTHONPATH=maize python field/tests.py to test the extensions. Photo credits are in photography.html.
