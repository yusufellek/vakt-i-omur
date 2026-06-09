# Vakt-i Ömür

> A personal Islamic lifestyle assistant for Turkish-speaking Muslims.  
> Write your day in natural language — the app schedules dhikr reminders in the background.

<p align="center">
  <img src="assets/icon.png" alt="Vakt-i Ömür" width="120" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Expo-54-black?logo=expo" />
  <img src="https://img.shields.io/badge/React%20Native-0.81-blue?logo=react" />
  <img src="https://img.shields.io/badge/TypeScript-5.9-blue?logo=typescript" />
  <img src="https://img.shields.io/badge/Firebase-Auth-orange?logo=firebase" />
  <img src="https://img.shields.io/badge/Groq-llama--3.3--70b-green" />
  <img src="https://img.shields.io/badge/Platform-iOS%20%7C%20Android-lightgrey" />
</p>

---

## What is this?

**Vakt-i Ömür** ("Time of Life") is a mobile app that bridges Islamic practice and daily life. The core feature: a user writes their day in free-form Turkish text ("I'll commute to work at 8, have lunch at 1, pray Dhuhr after, head home by 6"), and an LLM parses each activity, maps it to a dhikr category, and automatically schedules notification reminders — all offline-first.

Built for personal use, designed to be free forever.

---

## Features

| Feature | Status |
|---|---|
| **Plan Your Day** — natural language → dhikr alarms | ✅ Done |
| Prayer times for 16 Turkish cities (Diyanet method) | ✅ Done |
| 65 dhikrs from Al-Adhkar, grouped & rotated | ✅ Done |
| Daily streak tracker | ✅ Done |
| Calendar view with completion indicators | ✅ Done |
| Recurring plans (daily / weekly) | ✅ Done |
| Firebase Auth (Email + Apple Sign-In) | ✅ Done |
| Profile screen (name, password, notifications, city) | ✅ Done |
| Dark / Light mode | 🔜 v2 |
| Hadith & Dua libraries | 🔜 v3 |
| Voice input (Groq Whisper) | 🔜 v4 |

---

## Architecture

### System Overview

```mermaid
graph TB
    subgraph App["Mobile App (iOS / Android)"]
        direction TB
        Screens["Screens & Components"]
        Store["Zustand Store\n(appStore · authStore)"]
        DB[("expo-sqlite\nLocal Database")]
        NS["Notification Service\n(max 60 slots · 14 days)"]
    end

    subgraph External["External Services"]
        FB["Firebase Auth\n(Email · Apple)"]
        Groq["Groq API\nllama-3.3-70b (free tier)"]
        Adhan["adhan library\nPrayer time calc"]
    end

    subgraph OS["Operating System"]
        Notif["iOS / Android\nNotification Layer"]
    end

    Screens -->|reads/writes| Store
    Store -->|persist| DB
    Store -->|reschedule on change| NS
    Screens -->|sign in / out| FB
    Screens -->|parse day plan| Groq
    Screens -->|calculate prayer times| Adhan
    NS -->|scheduleNotificationAsync| Notif
```

### "Plan Your Day" Feature Flow

```mermaid
sequenceDiagram
    actor User
    participant Sheet as DayPlannerSheet
    participant Groq as Groq API
    participant Parser as Response Parser
    participant DB as SQLite
    participant NS as NotificationService

    User->>Sheet: Types day in natural language
    Sheet->>Groq: POST /chat/completions<br/>(llama-3.3-70b, temp 0.1)
    Groq-->>Sheet: [{activity, time_24h, category}]
    Sheet->>Parser: Extract array from response
    Parser-->>Sheet: ParsedActivity[]
    Sheet->>Sheet: Map category → dhikr_id<br/>(firstDhikrIdForCategory)
    loop For each activity
        Sheet->>DB: insertPlan(CalendarPlan)
    end
    Sheet->>NS: reschedulePlans(getAllPlans())
    NS->>NS: Cancel all → rebuild 14-day window
    NS-->>User: Dhikr notifications scheduled ✓
```

### Database Schema

```mermaid
erDiagram
    calendar_plans {
        text id PK
        text date
        text start_time
        text dhikr_id
        text category
        text title
        text recurrence
        integer weekday
        integer created_at
    }
    schedules {
        text id PK
        text title
        text category
        text start_time
        text icon_name
        integer enabled
    }
    completed_dhikrs {
        text id PK
        text dhikr_id
        integer completed_at
    }
    users {
        text uid PK
        text display_name
        text email
        text photo_url
        integer created_at
    }
```

### Navigation Structure

```mermaid
graph LR
    Auth --> Login
    Auth --> Register
    Login --> Onboarding
    Onboarding --> Tabs

    Tabs --> Home
    Tabs --> Calendar
    Tabs --> Schedule
    Tabs --> DhikrLibrary
    Tabs --> Profile

    Home -.->|modal| DayPlannerSheet
    Calendar -.->|modal| AddPlan
    DhikrLibrary -.->|push| DhikrDisplay
    Profile -.->|push| ChangeName
    Profile -.->|push| ChangePassword
    Profile -.->|push| CityPicker
    Profile -.->|push| Streak
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Expo ~54 / React Native 0.81 |
| Language | TypeScript 5.9 |
| State | Zustand 5 |
| Database | expo-sqlite v2 (sync API, offline-first) |
| Auth | Firebase Authentication |
| LLM | Groq API — `llama-3.3-70b-versatile` (free tier) |
| Prayer Times | `adhan` — Diyanet calculation method |
| Notifications | `expo-notifications` |
| Navigation | React Navigation (Stack + Bottom Tabs) |
| Fonts | Amiri (Arabic), Playfair Display, Inter |

---

## Project Structure

```
vakt-i-omur/
├── App.tsx                   # Root — navigation, auth listener, notification handler
├── app.config.js             # Dynamic Expo config (reads GROQ_API_KEY from env)
├── app.json                  # Static Expo config
├── .env.example              # Copy to .env and fill in your keys
│
├── src/
│   ├── components/
│   │   ├── AddIbadetSheet.tsx    # Bottom sheet for adding worship entries
│   │   ├── CategoryChip.tsx      # Dhikr category pill component
│   │   ├── DayPlannerSheet.tsx   # "Plan Your Day" — LLM-powered bottom sheet
│   │   ├── DhikrCard.tsx         # Single dhikr card with tap-to-complete
│   │   ├── EmptyState.tsx        # Reusable empty state
│   │   ├── Icon.tsx              # Feather icon wrapper
│   │   ├── PrimaryButton.tsx     # Styled CTA button
│   │   └── TimePickerModal.tsx   # iOS/Android time picker modal
│   │
│   ├── config/
│   │   └── firebase.ts           # Firebase app init
│   │
│   ├── constants/
│   │   ├── categories.ts         # DhikrCategory metadata (label, icon, color)
│   │   ├── defaultSchedules.ts   # 5 default plans inserted at onboarding
│   │   └── theme.ts              # Colors, spacing, typography tokens
│   │
│   ├── data/
│   │   └── dhikr-data.json       # 65 dhikrs — arabic, transliteration, translation
│   │
│   ├── database.ts               # SQLite schema init & default schedule seeding
│   │
│   ├── hooks/
│   │   ├── useCategories.ts
│   │   ├── useDhikrStats.ts
│   │   └── useScheduleItems.ts
│   │
│   ├── repositories/
│   │   ├── calendarRepository.ts # CRUD for calendar_plans
│   │   ├── dhikrRepository.ts    # Streak & completion tracking
│   │   ├── scheduleRepository.ts # Recurring schedule templates
│   │   └── userRepository.ts     # Firebase user profile sync
│   │
│   ├── screens/
│   │   ├── AddIbadetScreen.tsx
│   │   ├── AddPlanScreen.tsx
│   │   ├── AuthScreen.tsx
│   │   ├── CalendarScreen.tsx
│   │   ├── ChangeNameScreen.tsx
│   │   ├── ChangePasswordScreen.tsx
│   │   ├── CityPickerScreen.tsx
│   │   ├── DhikrDisplayScreen.tsx
│   │   ├── DhikrLibraryScreen.tsx
│   │   ├── HomeScreen.tsx
│   │   ├── LoginScreen.tsx
│   │   ├── OnboardingScreen.tsx
│   │   ├── ProfileScreen.tsx
│   │   ├── RegisterScreen.tsx
│   │   ├── ScheduleScreen.tsx
│   │   └── StreakScreen.tsx
│   │
│   ├── services/
│   │   ├── authService.ts        # Firebase Auth wrappers (Apple, Email)
│   │   ├── dailyDhikrService.ts  # Selects the daily featured dhikr
│   │   ├── dayPlannerService.ts  # Groq API call + response parser
│   │   ├── notificationService.ts# Schedule/cancel notifications (mutex, rotation)
│   │   └── prayerTimeService.ts  # Prayer time calc for 16 Turkish cities
│   │
│   ├── store/
│   │   ├── appStore.ts           # Plans, streak, daily dhikr, notifications toggle
│   │   └── authStore.ts          # Firebase user state
│   │
│   └── types.ts                  # Shared TypeScript types
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- Expo CLI: `npm install -g expo-cli`
- iOS: Xcode 15+ / macOS (for simulator or device)
- Android: Android Studio with an emulator or physical device
- A [Firebase project](https://console.firebase.google.com) with Authentication enabled
- A [Groq API key](https://console.groq.com) (free tier — 14,400 requests/day)

### Installation

```bash
git clone https://github.com/YOUR_USERNAME/vakt-i-omur.git
cd vakt-i-omur
npm install
```

### Environment Setup

```bash
cp .env.example .env
```

Edit `.env`:
```
GROQ_API_KEY=your_groq_api_key_here
```

### Firebase Setup

1. Create a project at [Firebase Console](https://console.firebase.google.com)
2. Enable **Email/Password** and **Apple** sign-in methods under Authentication
3. Add your Firebase config to `src/config/firebase.ts`
4. For Apple Sign-In on iOS, configure your App ID with the Sign In with Apple capability

### Run

```bash
# Start the Metro bundler
npm start

# Run on iOS simulator
npm run ios

# Run on Android emulator
npm run android
```

---

## Key Design Decisions

| Decision | Rationale |
|---|---|
| **Offline-first with expo-sqlite** | All plans, streaks, and completions live on-device. No sync needed for personal use. |
| **Groq free tier for NLP** | 14,400 requests/day is sufficient for personal use. No backend required. |
| **MAX 60 notification slots** | iOS/Android limit scheduled notifications. 60 slots across 14 days is the budget. |
| **Mutex on `reschedulePlans`** | Prevents duplicate rescheduling when multiple plan inserts happen simultaneously. |
| **`firstDhikrIdForCategory`** | LLM returns a category string; this maps it to a real dhikr ID using the same logic as the manual add flow. |
| **Batch insert pattern** | For bulk inserts, call `insertPlan()` N times then `reschedulePlans()` once — never call `addPlan()` in a loop (each call triggers a reschedule). |

---

## Notification Budget

The OS allows a maximum of ~64 scheduled notifications. This app caps at **60 slots** across **14 days ahead**.

```
60 slots ÷ 14 days = ~4 notifications/day on average
```

If a user has many recurring plans, older/lower-priority ones will not get a slot. The UI shows a warning when recurring plan count exceeds 9.

---

## License

MIT — see [LICENSE](LICENSE).

---

> *"Verily, in the remembrance of Allah do hearts find rest."* — Ra'd 13:28
