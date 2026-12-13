# User Flows — Dwellio (MVP v1)

## 1. Onboarding, Household Linking & Core Chore Loop

```mermaid
flowchart TD
    User([User]) -->|Creates account| Register[Register]
    User -->|Signs in| Login[Login]

    Register --> CreateHome[Create Household]
    Register --> JoinHome[Join Household via Invite Link]

    CreateHome --> Dashboard[View All Household Tasks]
    JoinHome --> Dashboard
    Login --> Dashboard

    CreateHome --> CreateTask[Create Household Task]
    JoinHome --> CreateTask
    Login --> CreateTask

    Dashboard --> CompleteTask[Complete Task]
    CreateTask --> CompleteTask

    Push[Receive Push Notification: Task Due Soon] -.->|Opens task| CompleteTask
    Push -.->|Triggers action| Dashboard
```

## 2. Domain Events Emerged from the Flow
1. `UserRegistered` / `UserLoggedIn`
2. `HouseholdCreated` / `MemberJoinedViaInvite`
3. `TaskCreated` (with assignee & due date/time)
4. `TaskDueSoonNotified` (Expo Remote Push Notification to all household members)
5. `TaskCompleted`
