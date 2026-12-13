# Product Brief — Dwellio (MVP v1)

## 1. Problem Statement
Households commonly coordinate chores through WhatsApp groups. Messages quickly get buried under daily conversations, ownership requires manual negotiation (*"who is taking this?"*), there is no clear visibility of pending vs. completed tasks, and there are no reliable scheduled reminders.

## 2. Target Personas
- **Household Members** (e.g., couples, families, or roommates sharing a home) who want clear ownership and timely reminders for recurring and one-off chores.

## 3. Core Loop (MVP v1)
1. Create a household (`home`) and invite members via link/code.
2. Create a task with a title, due date/time, and assigned member.
3. Receive a native remote push notification (via Expo Push Service) sent to all household members when a task is approaching its deadline.
4. Mark the task as completed so every member sees the updated status.

## 4. Non-Goals (Out of Scope for v1)
- Grocery / shopping lists
- Household expense splitting / finance tracking
- Preventive home maintenance logs
- In-app chat or gamification leaderboards
- App Store / Play Store production publishing (v1 runs via Expo Go / EAS preview)

## 5. Success Criteria (v1)
- Two household members use Dwellio for 7 consecutive days replacing the WhatsApp chore group, receiving push notifications on time and tracking task completion without missed chores.
