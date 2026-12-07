# Pochondo — Android App (APP-code)

React Native (Expo) mobile app for the Pochondo marketplace.  
Goal: build an **APK** you can share so others can download & install.

## Run in Expo Go (dev)

```bash
cd APP-code
npm install
npm start
```

## Build APK (share / download)

Uses [EAS Build](https://docs.expo.dev/build/introduction/). Free Expo account required.

### 1) Login (one time)

```bash
cd APP-code
npx eas-cli login
```

### 2) Link project (one time)

```bash
npx eas-cli init
```

### 3) Build APK

```bash
npm run build:apk
```

Same as: `eas build -p android --profile preview`

- Build runs in the cloud (~10–20 min).
- When finished, Expo gives an **APK download URL**.
- That link is what you share — anyone can download the APK and install (enable “unknown sources” on Android).

### 4) Download again later

```bash
npx eas-cli build:list
```

Or open [expo.dev](https://expo.dev) → your project → Builds.

## Demo logins

Password: `Password123!`

- `customer@marketplace.com`
- `vendor@marketplace.com`
- `admin@marketplace.com`
- `superadmin@marketplace.com`

## Notes

- `eas.json` → `preview` profile outputs **APK** (internal share).
- `production` profile outputs **AAB** (Play Store).
- This folder is independent of the Vite web app; delete anytime.
