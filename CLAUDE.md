@AGENTS.md

# Vakt-i Ömür — Project Constitution

Read this every conversation. Do not deviate.

---

## Project Vision

A personal Islamic lifestyle assistant for Turkish-speaking Muslims.
The user writes their day in natural language; the app schedules dhikr reminders in the background.
Target audience: the developer's family and close friends.
Platform: iOS + Android (Expo/React Native).
Distribution: TestFlight — App Store is not a current goal.
Cost constraint: entirely free, no paid APIs or self-hosted servers.

---

## Core Architecture

### 1. Auth Layer
- Firebase Authentication (email/password + Apple Sign-In)
- `authStore.ts` (Zustand) — user, initialized, listenToAuthState()
- Splash screen stays visible until auth state is resolved (`isReady` flag)

### 2. Database
- `expo-sqlite` — local, offline-first, no sync
- `src/database.ts` — schema init, table creation
- Repositories: `calendarRepository`, `dhikrRepository`, `scheduleRepository`, `userRepository`
- All DB calls are synchronous (uses expo-sqlite v2 sync API)

### 3. Plan & Notification System
- `CalendarPlan` type: `{ id, date, start_time, dhikr_id, category, title, recurrence, weekday }`
- `recurrence`: 'none' (single day) | 'daily' | 'weekly'
- `notificationService.ts`:
  - MAX_SLOTS = 60 notifications, 14 days ahead
  - `isRescheduling` mutex — prevents concurrent reschedule calls
  - `reschedulePlans(plans)` — cancels all notifications and reschedules from scratch
  - `rescheduleAll()` — backward-compat shim, fetches getAllPlans() and calls reschedulePlans
- `appStore.ts` `addPlan()` — calls insertPlan() + getAllPlans() + reschedulePlans() in sequence

### 4. Prayer Times
- `adhan` library — calculated using the Diyanet method
- `prayerTimeService.ts` — calculatePrayerTimes(city, date)
- City selection stored in AsyncStorage (key: 'selectedCity')
- 16 Turkish cities hardcoded

### 5. Dhikr System
- `src/data/dhikr-data.json` — all dhikr data
- `DhikrCategory`: traveling | eating | sleeping | waking | entering_home | leaving_home | work_task | prayer
- Group logic: dhikrs with the same group_id are displayed together (DhikrDisplayScreen)
- `firstDhikrIdForCategory(category)` — returns the first dhikr_id for a given category

### 6. State Management
- Zustand: `appStore` (plans, streak, dailyDhikr) + `authStore` (user, auth state)
- Reading from store: `useAppStore((s) => s.plans)`
- For batch plan inserts: all `insertPlan()` calls → single `reschedulePlans()` (avoids mutex drops)

### 7. Navigation
- Stack (root): Auth → Login/Register → Onboarding → Tabs
- Tabs: Home | CalendarTab | Schedule | DhikrLibrary
- Stack (modals): AddPlan, DhikrDisplay, CityPicker

---

## Build Priority Order

1. **"Write Your Day, Set Dhikr"** — natural language → dhikr alarm (this first)
2. **Profile screen** — name, password, dark/light mode, notifications, location, help
3. **Dhikr/Hadith/Dua libraries** — expand existing DhikrLibrary

---

## Known Issues & Solutions

### Issue 1: Expo Notifications + Cold Start Navigation
**Problem:** `addNotificationResponseReceivedListener` fires before React Navigation mounts on cold start. `navigationRef.navigate()` silently fails.

**Solution (in place in App.tsx):**
```typescript
function navigateToDhikr(payload: any) {
  if (navigationRef.current?.isReady()) {
    navigationRef.current.navigate('DhikrDisplay', payload);
  } else {
    const interval = setInterval(() => {
      if (navigationRef.current?.isReady()) {
        clearInterval(interval);
        navigationRef.current.navigate('DhikrDisplay', payload);
      }
    }, 100);
    setTimeout(() => clearInterval(interval), 2000);
  }
}
```
Check isReady(), otherwise poll every 100ms, give up after 2s.

### Issue 2: reschedulePlans Mutex
**Problem:** Multiple rapid `reschedulePlans()` calls cause the mutex to drop the second call. Batch plan inserts end up with missing notifications.

**Solution:** In batch operations, call all `insertPlan()` calls first, then call `getAllPlans()` → `reschedulePlans()` exactly once. Since `appStore.addPlan()` reschedules on every call, use `insertPlan()` directly for batch inserts, then call `loadPlans()` once at the end.

### Issue 3: Natural Turkish Language Parsing
**Problem:** Ambiguous or informal Turkish sentences ("farzediyorum çalışacağım", "ise gidecegim") cannot be solved with rule-based regex/NLP. Turkish morphology (agglutinative language) makes this approach infeasible.

**Solution:** Groq API (llama-3.3-70b, free tier, 14,400 requests/day).
Schema: `[{activity: string, time_24h: string|null, category: DhikrCategory}]`
Fallback category: 'work_task'. Parse failure → manual AddPlan flow.

### Issue 4: DhikrCategory → dhikr_id Mapping
**Problem:** LLM returns a category string but `CalendarPlan.dhikr_id` requires a real ID from dhikr-data.json.

**Solution:** Use `firstDhikrIdForCategory(category)` — same logic as AddPlanScreen, reads the first ID for the category from dhikr-data.json.

### Issue 5: API Key Security (Accepted Tradeoff)
**Problem:** Groq/Gemini API key embedded in a mobile binary can be extracted.

**Solution (accepted for personal use):**
Store in `.env`, read via `app.config.js` → `expo-constants`.
If submitting to App Store, a Firebase Cloud Functions proxy will be required.

---

## Key Decisions

- **Offline-first:** expo-sqlite, all features work without internet
  (except the LLM feature — that requires connectivity)
- **Free forever:** Groq free tier is sufficient (personal use)
- **"Write Your Day" before Profile:** This feature is the product differentiator
- **Notification budget:** MAX_SLOTS = 60 / 14 days — critical to manage on active users
- **Prayer time conflict warning:** WARN only, no auto-reschedule (user decides)

---

## Future Features (Prioritized)

### Profile Screen (v2)
- Update display name
- Change password
- Dark/Light mode toggle
- Notification settings (on/off, sound/vibration)
- Location/city setting
- Help system

### Library Expansion (v3)
- Dhikr library (existing, to be expanded)
- Hadith library (new)
- Dua library (new)

### Voice Input (v4)
- Turkish voice plan entry via Groq Whisper free tier
- Microphone recording with expo-av

---

## Skill Routing

When the user's request matches an available skill, invoke it via the Skill tool.

Key routing rules:
- Product ideas/brainstorming → invoke /office-hours
- Strategy/scope → invoke /plan-ceo-review
- Architecture → invoke /plan-eng-review
- Design system/plan review → invoke /design-consultation or /plan-design-review
- Full review pipeline → invoke /autoplan
- Bugs/errors → invoke /investigate
- QA/testing site behavior → invoke /qa or /qa-only
- Code review/diff check → invoke /review
- Visual polish → invoke /design-review
- Ship/deploy/PR → invoke /ship or /land-and-deploy
- Save progress → invoke /context-save
- Resume context → invoke /context-restore
