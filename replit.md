# Hydrate - Daily Water Tracker

A polished mobile app built with Expo Router for tracking daily water intake.

## Architecture

- **Framework**: Expo (SDK 54) with Expo Router file-based routing
- **Frontend**: React Native with TypeScript
- **Backend**: Express.js (serves landing page + API)
- **State**: React Context (WaterContext) + AsyncStorage for persistence
- **Charts**: react-native-svg for weekly bar charts
- **Navigation**: Native tabs with liquid glass on iOS 26+, BlurView fallback

## App Structure

```
app/
  _layout.tsx              # Root layout with providers (QueryClient + WaterProvider)
  (tabs)/
    _layout.tsx            # Tab layout (NativeTabs / ClassicTabs)
    index.tsx              # Today screen - progress ring + quick-add
    history.tsx            # 30-day history log
    stats.tsx              # Weekly bar chart + statistics
    settings.tsx           # Goal + preset settings + data management
context/
  WaterContext.tsx         # Global state: entries, settings, week data
lib/
  storage.ts               # AsyncStorage helpers for entries + settings
  query-client.ts          # React Query client + API utilities
constants/
  colors.ts                # Theme: deep navy + cyan/teal palette
```

## Theme

- Background: `#0A1628` (deep navy)
- Primary: `#00B4D8` (ocean cyan)
- Accent: `#90E0EF` (light blue)
- Success: `#06D6A0` (teal green)
- Font: Inter (400, 500, 600, 700)

## Features

- Animated SVG progress ring showing daily intake vs goal
- Quick-add preset buttons (up to 4 configurable amounts)
- Custom amount entry via modal sheet
- Per-day history log for past 30 days
- Weekly bar chart with goal line
- Statistics: avg, best, streak, goals hit
- Settings: daily goal, preset amounts, data management

## Data Storage

AsyncStorage keys:
- `hydrate_entries_YYYY-MM-DD` → `WaterEntry[]` per day
- `hydrate_settings` → `WaterSettings` (goal + presets)

## Workflows

- **Start Backend**: `npm run server:dev` (Express on port 5000)
- **Start Frontend**: `npm run expo:dev` (Metro on port 8081)
