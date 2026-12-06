# FarmConnect Zambia native app
Expo SDK 54 / React Native. No WebView shell. Public market prices, saved commodities, buyer summaries and news read the existing public API. Listing forms, forecasting charts and auxiliary tools open the existing site in the system browser. Offline storage is restricted to public price records and local favorites.

GitHub Actions produces an unsigned device IPA for iLoader testing, and an Android debug APK for testing. These are not store-ready signed releases. Android release AAB and iOS store signing require developer credentials, privacy disclosures, release validation and store review. Run `npm install`, `npx expo install --check` and `npm run check` in native. Icon is generated in CI from the repository's existing SVG.
