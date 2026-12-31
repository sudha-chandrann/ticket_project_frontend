# Ticket Management System

A help-desk backend where users raise tickets, employees work on them and admins oversee everything. It includes live notifications, an AI ticket assistant and "chat with your PDF".

It has an **Angular frontend** and **two backend servers sharing one PostgreSQL database**:

| Server | Folder | Default address | Job |
|---|---|---|---|
| Angular ("Ticket Desk") | `frontend/` | `localhost:4200` | Web interface |
| Django | `django-backend/` | `127.0.0.1:8000` | Accounts, tickets, comments, notifications, AI assistant, PDF chat, admin panel |
| aiohttp | `aiohttp_server/` | `127.0.0.1:8080` | Async ticket REST API, WebSocket push, health check |

## Contents

1. [Features](#features)
2. [How the system works](#how-the-system-works)
3. [Flow diagrams](#flow-diagrams)
4. [Frontend flows](#frontend-flows)
5. [Project structure](#project-structure)
6. [Setup](#setup)
7. [API reference](#api-reference)
8. [Logging and errors](#logging-and-errors)
9. [Known issues and limitations](#known-issues-and-limitations)

## Features

### Accounts and roles
- Register as a **User** or an **Employee**, with login, logout and a "who am I" endpoint.
- Users are active immediately. Employees must give name, email and department, then wait for admin approval.
- Admins approve or reject employees through the API or the Django admin.
- Emails must be unique. Django's password validators are applied.
- A profile is created automatically for every new account.
- Session login with CSRF protection on Django; signed one-hour tokens for aiohttp and WebSocket.

| Role | Who | Sees | Can change | Can delete |
|---|---|---|---|---|
| Admin | superuser | All tickets | All fields | Yes |
| Creator | whoever raised the ticket | That ticket | title, description, priority, status, assignee | No |
| Assignee | staff or employee assigned to it | That ticket | status, resolution | No |

A person who is both creator and assignee gets both sets of fields.

### Tickets
- Create, list, view, update and delete.
- Status: `open`, `in_progress`, `resolved`, `closed`. Priority: `low`, `medium` (default), `high`.
- Assign only to active staff or employees.
- Titles need at least 5 characters (maximum 200).
- Marking a ticket `resolved` requires a resolution (maximum 5000 characters).
- Tickets created by non-admins always start as `open`.
- Employee list for the assignee picker.

### Comments
- Comments of 1 to 2000 characters on any ticket you can see.
- Admins can also add comments inline in the Django admin.
- **Listing comments is currently broken.** See [Known issues](#known-issues-and-limitations).

### Notifications
- Saved in the database when a ticket is created, updated, assigned or deleted.
- Live push over WebSocket using PostgreSQL `LISTEN/NOTIFY`.
- Unread count, mark one as read, mark all as read.
- The person who made the change is not notified.

### AI ticket assistant
- Questions in plain English, such as "show my high priority pending tickets".
- Filters by ticket number, status, priority, "my" and "about <word>".
- Ticket summaries ("summarize ticket 3").
- Troubleshooting suggestions ("how do I fix ticket 3").
- Hands off to human support when you ask, or when something "still doesn't work".
- Read-only, and only uses tickets you are allowed to see.
- Chat history (last 30) with a clear option.

### PDF chat
- Multiple private chats per user.
- Up to 5 PDFs per chat, each up to 10 MB and 200 pages.
- Answers come from your documents, with file name and page as sources.
- Understands follow-up questions.
- Deleting a chat also removes its files and vectors.

### Operations
- Django admin for tickets, comments, notifications and employee approval.
- Paginated async API, health check, request logging with rotating log files.

### Web interface

| Screen | Route | Who | What you can do |
|---|---|---|---|
| Login | `/login` | Guests | Log in, show password, see pending or rejected messages |
| Register | `/register` | Guests | Sign up as User or Employee; extra fields appear for employees |
| Dashboard | `/` | Logged in | Counts (total, open, in progress, resolved, assigned to me) and 5 recent tickets |
| All Tickets | `/tickets` | Logged in | Every ticket you can see; search by title, filter by status |
| My Tickets | `/my-tickets` | Logged in | Tickets you created or are assigned to |
| Create / Edit | `/tickets/new`, `/tickets/:id/edit` | Logged in | Fields you may not change are disabled or hidden |
| Ticket detail | `/tickets/:id` | Logged in | Details, resolution, comments, update; delete for admins |
| Notifications | `/notifications` | Logged in | List, open the ticket, mark one or all as read |
| AI Assistant | `/assistant` | Logged in | Chat about your tickets, clear history |
| PDF Chat | `/pdf-chat`, `/pdf-chat/:id` | Logged in | Create and delete chats, upload PDFs, ask questions, see sources |
| Profile | `/profile` | Logged in | Username and role |
| Approvals | `/approvals` | Admin | Pending, approved and rejected employees; approve or reject |

Across all screens: a collapsible sidebar (starts collapsed on small screens) with an unread badge and your PDF chats, pop-up notifications for 5 seconds, automatic WebSocket reconnect, and logout.

## How the system works

```mermaid
flowchart LR
    C["Angular app :4200"]
    A["Admin browser"]
    subgraph D["Django :8000"]
        AC["accounts"]
        TK["tickets"]
        AS["assistant"]
        DC["docchat"]
    end
    subgraph H["aiohttp :8080"]
        API["Ticket REST API"]
        WS["WebSocket /ws"]
    end
    PG[("PostgreSQL")]
    VDB[("ChromaDB")]
    FS[("private_uploads")]
    LLM["Groq LLM"]

    C -->|"/api via dev proxy, session + CSRF"| D
    C <-->|"/ws via dev proxy"| WS
    X["Other API clients"] -->|"Bearer token"| API
    A --> D
    AC --> PG
    TK --> PG
    AS --> PG
    DC --> PG
    API --> PG
    TK -->|"pg_notify"| PG
    PG -->|"LISTEN ticket_events"| WS
    AS --> LLM
    DC --> LLM
    DC --> VDB
    DC --> FS
```

- **The frontend talks to one origin.** The Angular dev server forwards `/api` to Django and `/ws` to aiohttp. It does not use the aiohttp REST API.
- **Django owns the database schema.** aiohttp reads and writes the same tables with raw SQL through `asyncpg`.
- **PostgreSQL is also the message bus.** Either server saves notification rows and calls `pg_notify`. aiohttp listens and forwards each message to that user's open sockets.
- **The two servers share `WS_SECRET`.** Django signs a token and aiohttp verifies it.
- **AI features use LangGraph** for the flow and **Groq** for the model. PDF search uses a local `all-MiniLM-L6-v2` embedding model with ChromaDB.

Ticket text and retrieved PDF excerpts are sent to Groq to produce answers.

### Data model

```mermaid
erDiagram
    USER ||--|| PROFILE : has
    USER ||--o{ TICKET : creates
    USER |o--o{ TICKET : "is assigned"
    TICKET ||--o{ TICKET_COMMENT : has
    USER ||--o{ TICKET_COMMENT : writes
    USER ||--o{ NOTIFICATION : receives
    USER ||--o{ CHAT_MESSAGE : asks
    USER ||--o{ CHAT : owns
    CHAT ||--o{ DOCUMENT : contains
    CHAT ||--o{ MESSAGE : contains
```

`NOTIFICATION` stores a plain ticket ID, so it remains after the ticket is deleted. `CHAT_MESSAGE` belongs to the ticket assistant; `CHAT` and `MESSAGE` belong to PDF chat.

## Flow diagrams

### 1. Registration and approval

```mermaid
flowchart TD
    S["POST /api/auth/register/"] --> V{"Form valid?"}
    V -->|No| E["400 with errors"]
    V -->|Yes| T{"Account type"}
    T -->|User| U["Active and approved"]
    T -->|Employee| P["Inactive and pending"]
    P --> R{"Admin decision"}
    R -->|Approve| AP["Active and approved"]
    R -->|Reject| RJ["Inactive and rejected"]
    U --> L["Can log in"]
    AP --> L
```

### 2. Login and token

```mermaid
sequenceDiagram
    participant C as Client
    participant D as Django
    participant A as aiohttp
    C->>D: GET /api/auth/me/
    D-->>C: CSRF cookie, user is null
    C->>D: POST /api/auth/login/ with X-CSRFToken
    alt account pending or rejected, password correct
        D-->>C: 403 with reason
    else wrong username or password
        D-->>C: 400
    else success
        D-->>C: session cookie
    end
    C->>D: GET /api/auth/me/
    D-->>C: user and ws_token, valid 1 hour
    C->>A: open /ws and send token within 10 s
    alt token valid
        A-->>C: stays connected
    else invalid, expired or late
        A-->>C: close with code 4001
    end
```

### 3. Who can see and change a ticket

```mermaid
flowchart TD
    R["Request for a ticket"] --> S{"Admin?"}
    S -->|Yes| ALL["View, edit all fields, delete"]
    S -->|No| O{"Creator or assignee?"}
    O -->|No| NF["404 Not found"]
    O -->|Yes| AC{"Action"}
    AC -->|View| OK["Allowed"]
    AC -->|Delete| F["403 Forbidden"]
    AC -->|Edit| FL{"Only fields your role allows?"}
    FL -->|Yes| OK
    FL -->|No| F
```

### 4. Ticket lifecycle

```mermaid
stateDiagram-v2
    [*] --> open : created
    open --> in_progress : work starts
    in_progress --> resolved : resolution required
    resolved --> closed : confirmed
    resolved --> open : reopened
    closed --> [*]
```

This is the typical path. The code does **not** enforce the order: anyone allowed to edit `status` can move between any two values.

### 5. Create, update or delete a ticket

```mermaid
flowchart TD
    Q["Request"] --> AU{"Logged in?"}
    AU -->|No| E1["401"]
    AU -->|Yes| PE{"Permitted?"}
    PE -->|No| E2["403 or 404"]
    PE -->|Yes| VA{"Data valid?"}
    VA -->|No| E3["400"]
    VA -->|Yes| TX["Start transaction"]
    TX --> SV["Save or delete ticket"]
    SV --> NT["Insert notifications"]
    NT --> PN["pg_notify"]
    PN --> CM["Commit, then PostgreSQL delivers the event"]
```

### 6. Real-time notifications

```mermaid
sequenceDiagram
    participant U as Actor
    participant S as Django or aiohttp
    participant P as PostgreSQL
    participant W as aiohttp listener
    participant R as Recipient
    U->>S: change a ticket
    S->>P: save ticket and notification rows
    S->>P: pg_notify on ticket_events
    P-->>W: payload, after commit
    W-->>R: send text over WebSocket
    R->>S: GET /api/notifications/ on Django
    R->>S: POST /api/notifications/read/ on Django
```

Recipients are the creator, the assignee and the previous assignee, minus the actor and inactive accounts. Offline users see the saved notification later.

### 7. Comments

```mermaid
flowchart TD
    Q["/api/tickets/id/comments/"] --> V{"Can see the ticket?"}
    V -->|No| NF["404"]
    V -->|Yes| M{"Method"}
    M -->|POST| L{"1 to 2000 characters?"}
    L -->|No| E["400"]
    L -->|Yes| SV["Save comment, return 201"]
    SV --> B["Sends an event aiohttp cannot read, so no notification"]
    M -->|GET| X["Server error 500"]
```

This shows current behaviour, including both bugs.

### 8. AI ticket assistant

```mermaid
flowchart TD
    Q["POST /api/assistant/chat/"] --> C{"check_question"}
    C -->|Greeting| G["Reply with a hint"]
    C -->|Wants a human| H["Give support contact"]
    C -->|Summary or fix without ticket number| W["Ask which ticket"]
    C -->|Normal question| S["search: filters from words, visible tickets only, max 20"]
    S --> F{"Found any?"}
    F -->|No| N["No matching ticket"]
    F -->|Yes| K{"Intent"}
    K -->|Summarize| SM["write_summary"]
    K -->|Troubleshoot| TS["troubleshoot, adds support contact"]
    K -->|Other| AN["write_answer"]
    SM --> LLM["Groq"]
    TS --> LLM
    AN --> LLM
    LLM --> SAVE["Save question and answer"]
    G --> SAVE
    H --> SAVE
    W --> SAVE
    N --> SAVE
```

Comments are included only when one ticket is asked for by number.

### 9. PDF upload

```mermaid
flowchart TD
    U["POST /api/docchat/chats/id/documents/"] --> O{"Your chat?"}
    O -->|No| NF["404"]
    O -->|Yes| L["Lock chat row"]
    L --> M{"At most 5 PDFs?"}
    M -->|No| E["400"]
    M -->|Yes| V{"Every file passes: extension, size, header, not encrypted, 1 to 200 pages?"}
    V -->|No| E
    V -->|Yes| SV["Save files as processing"]
    SV --> X["Extract text page by page"]
    X --> T{"Text found?"}
    T -->|No| FA["Status failed"]
    T -->|Yes| CH["Split into 800 character chunks, 100 overlap"]
    CH --> EM["Embed and store in ChromaDB"]
    EM --> R["Status ready"]
```

Processing happens during the request, so large uploads take longer. The first one also loads the embedding model.

### 10. Asking a PDF question

```mermaid
flowchart TD
    Q["POST /api/docchat/chats/id/ask/"] --> R{"Has a ready PDF?"}
    R -->|No| E["400"]
    R -->|Yes| RT["retrieve: top 5 chunks from this chat only"]
    RT --> C{"Any chunks?"}
    C -->|No| NF["Not found in documents"]
    C -->|Yes| LLM["Groq answers from excerpts and last 3 messages"]
    LLM --> A{"Reply is NOT_FOUND?"}
    A -->|Yes| NF
    A -->|No| S["Attach cited file names and pages"]
    NF --> SV["Save message"]
    S --> SV
```

### 11. Deleting a PDF chat

```mermaid
flowchart LR
    D["DELETE chat"] --> V["Delete vectors"] --> F["Delete files"] --> R["Delete database rows"]
```

### 12. aiohttp request

```mermaid
flowchart LR
    Q["Request"] --> E["error_middleware"] --> L["request_logging_middleware"] --> A{"Bearer token and active user?"}
    A -->|No| U["401"]
    A -->|Yes| V["Pydantic validation"] --> P["Permission check"] --> DB[("PostgreSQL")]
```

`/health` skips authentication.

## Frontend flows

### 13. Page navigation and route guards

```mermaid
flowchart TD
    N["Open a route"] --> ME["GET /api/auth/me/"]
    ME --> G{"Which guard?"}
    G -->|Guest page| A{"Logged in?"}
    A -->|No| P1["Show login or register"]
    A -->|Yes| H["Go to dashboard"]
    G -->|Protected page| B{"Logged in?"}
    B -->|No| L["Go to /login"]
    B -->|Yes| P2["Show page"]
    G -->|Admin page| C{"Is admin?"}
    C -->|No| H
    C -->|Yes| P3["Show approvals"]
```

### 14. Screen map

```mermaid
flowchart LR
    REG["Register"] <--> LOG["Login"]
    LOG --> DASH["Dashboard"]
    DASH --> DET["Ticket detail"]
    LIST["All / My Tickets"] --> DET
    LIST --> NEW["Create ticket"]
    NEW --> DET
    DET --> EDIT["Edit ticket"]
    EDIT --> DET
    NOTE["Notifications"] --> DET
    SIDE["Sidebar"] --> DASH
    SIDE --> LIST
    SIDE --> NEW
    SIDE --> NOTE
    SIDE --> AI["AI Assistant"]
    SIDE --> PDF["PDF Chat"]
    SIDE --> PRO["Profile"]
    SIDE --> APP["Approvals, admin only"]
```

### 15. Live updates in the browser

```mermaid
flowchart TD
    S["Sidebar appears after login"] --> O["Open /ws and send token"]
    O --> R["Reload notifications and tickets"]
    O --> W{"Socket event"}
    W -->|Message| T["Show pop-up"]
    T --> R
    W -->|Closed| D["Wait 3 s"]
    D --> ME{"Still logged in?"}
    ME -->|Yes, fresh token| O
    ME -->|No| L["Go to /login"]
    ME -->|Server unreachable| D
```

On the ticket detail page, a new notification also reloads the comments.

### 16. Saving a ticket from the form

```mermaid
flowchart TD
    F["Open form"] --> N{"New ticket?"}
    N -->|Yes| A["Enable title, description, priority, assignee. Admins also get status"]
    N -->|No| B["Load ticket and its editable list"]
    B --> C{"Anything editable?"}
    C -->|No| V["Redirect to detail page"]
    C -->|Yes| E["Enable only those fields"]
    A --> S["Send only allowed fields: POST or PUT"]
    E --> S
    S --> R{"Server accepts?"}
    R -->|No| ER["Show error on the form"]
    R -->|Yes| V
```

## Project structure

```text
ticket_project/
├── requirements.txt
├── django-backend/
│   ├── manage.py
│   ├── config/        settings, URLs, request logging middleware
│   ├── accounts/      registration, login, roles, approval, WebSocket token
│   ├── tickets/       tickets, comments, notifications, permissions
│   ├── assistant/     AI ticket assistant (LangGraph)
│   └── docchat/       PDF chat (RAG)
├── frontend/          Angular app
│   ├── proxy.conf.json
│   └── src/app/
│       ├── core/      services, route guards, models
│       ├── layout/    sidebar
│       └── features/  one folder per screen
└── aiohttp_server/
    ├── app.py         startup, database listener, /ws
    ├── routes.py
    ├── handlers/      tickets, websocket, health
    ├── middleware/    errors and request logging
    ├── schemas/       Pydantic models
    ├── database/      asyncpg pool
    └── utils/         token check, logging, helpers
```

## Setup

### Requirements
- Python 3.12 or newer
- PostgreSQL
- Node.js for Angular 22 (checked with 22.24.0) and npm
- A [Groq API key](https://console.groq.com) for the AI features
- Internet access on first PDF use, to download the embedding model

`requirements.txt` pins PyTorch with NVIDIA CUDA packages. On macOS, Windows or a machine without a GPU, you may need to remove the `nvidia-*`, `cuda-*` and `triton` lines and `uvloop` (Windows).

### 1. Install

```bash
cd ticket_project
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Create the database

```sql
CREATE USER ticket_user WITH PASSWORD 'change-me';
CREATE DATABASE ticket_db OWNER ticket_user;
```

### 3. Create two `.env` files

Each server reads its own file.

`django-backend/.env`

```env
DJANGO_SECRET_KEY=replace-with-a-long-random-string
DB_NAME=ticket_db
DB_USER=ticket_user
DB_PASSWORD=change-me
DB_HOST=127.0.0.1
DB_PORT=5432
WS_SECRET=replace-with-another-random-string
GROQ_API_KEY=your-groq-key
# optional
GROQ_MODEL=openai/gpt-oss-120b
SUPPORT_CONTACT=support@example.com
PG_NOTIFY_CHANNEL=ticket_events
WS_URL=ws://127.0.0.1:8080/ws
```

`aiohttp_server/.env`

```env
DB_NAME=ticket_db
DB_USER=ticket_user
DB_PASSWORD=change-me
DB_HOST=127.0.0.1
DB_PORT=5432
WS_SECRET=same-value-as-django
PG_NOTIFY_CHANNEL=ticket_events
# optional
AIOHTTP_HOST=127.0.0.1
AIOHTTP_PORT=8080
DB_POOL_MIN_SIZE=2
DB_POOL_MAX_SIZE=10
LOG_LEVEL=INFO
```

`WS_SECRET` and `PG_NOTIFY_CHANNEL` must match in both.

### 4. Run

Terminal 1:

```bash
cd django-backend
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Terminal 2:

```bash
cd aiohttp_server
python app.py
```

Check `http://127.0.0.1:8080/health`. The admin panel is at `http://127.0.0.1:8000/admin/`.

Terminal 3, the frontend:

```bash
cd frontend
npm ci
npm start -- --proxy-config proxy.conf.json
```

Open `http://localhost:4200`. The proxy option is required: without it, API calls and the WebSocket do not reach the backends.

| Command | Purpose |
|---|---|
| `npm run build` | Production build into `dist/`. Needs internet access to inline the Google font |
| `npm test` | Unit tests (Vitest) |

## API reference

### Django (port 8000)

Uses the session cookie. Send `X-CSRFToken` on POST, PUT and DELETE; `GET /api/auth/me/` sets the CSRF cookie. Django rotates it at login, so read it again afterwards.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/register/` | `username`, `password1`, `password2`, `account_type`, `first_name`, `last_name`, `email`, `department` |
| POST | `/api/auth/login/` | `username`, `password` |
| POST | `/api/auth/logout/` | Log out |
| GET | `/api/auth/me/` | Current user and token |
| GET | `/api/employees/` | Possible assignees |
| GET, POST | `/api/tickets/` | List or create |
| GET, PUT, DELETE | `/api/tickets/<id>/` | View, update, delete |
| GET, POST | `/api/tickets/<id>/comments/` | `text` |
| GET | `/api/notifications/` | Unread count and items |
| POST | `/api/notifications/<id>/read/` | Mark one read |
| POST | `/api/notifications/read/` | Mark all read |
| POST | `/api/assistant/chat/` | `question`, up to 500 characters |
| GET, DELETE | `/api/assistant/history/` | View or clear history |
| GET | `/api/admin/registrations/?status=pending` | Admin: `pending`, `approved`, `rejected` |
| POST | `/api/admin/registrations/<id>/<approve or reject>/` | Admin: decide |
| GET, POST | `/api/docchat/chats/` | List or create (`title`) |
| GET, DELETE | `/api/docchat/chats/<id>/` | View or delete |
| POST | `/api/docchat/chats/<id>/documents/` | Multipart field `files` |
| POST | `/api/docchat/chats/<id>/ask/` | `question`, up to 1000 characters |

**Updating with PUT:** send every field listed in the ticket's `editable` array. Omitted fields can fail validation or be cleared (for example `description` or `assigned_to`).

### aiohttp (port 8080)

Send `Authorization: Bearer <ws_token>`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Server and database check |
| GET | `/api/tickets?limit=50&offset=0` | Paginated list (limit 1 to 200) |
| POST | `/api/tickets` | Create |
| GET | `/api/tickets/{id}` | View |
| PATCH | `/api/tickets/{id}` | Partial update |
| DELETE | `/api/tickets/{id}` | Admin only |
| GET | `/ws` | WebSocket. Send the token as the first message |

aiohttp uses `assigned_to_id` where Django uses `assigned_to`.

## Logging and errors

| Server | Log file | Contents |
|---|---|---|
| Django | `django-backend/logs/requests.log` | Method, path, status, duration, user, IP |
| aiohttp | `aiohttp_server/logs/aiohttp_service.log` | Requests, sockets, errors (also printed to the terminal) |

Files rotate at about 1 MB with 3 backups. aiohttp returns errors as JSON. If an AI service fails, the user gets a "try again" message.

## Known issues and limitations

**Bugs** (in `comment_list`, `django-backend/tickets/views.py`):
1. `GET` comments fails with a 500 error, because it runs create code using an undefined `text` and then reads an undefined `comments`.
2. `POST` comment calls `send_ticket_event`, whose payload has no `notifications` key. No notification is saved, and aiohttp logs "Could not send notification".

In the web app, posted comments appear at first but are gone after reloading, and the page says "No comments yet".

A likely fix, not yet tested:

```python
    if request.method == "POST":
        text = body(request).get("text")
        if not isinstance(text, str) or not 0 < len(text.strip()) <= 2000:
            return JsonResponse({"error": "Write 1 to 2000 characters."}, status=400)
        with transaction.atomic():
            comment = TicketComment.objects.create(
                ticket=ticket, author=request.user, text=text.strip()
            )
            notify("comment_added", ticket, request.user.id)
        return JsonResponse(comment_dict(comment), status=201)

    comments = ticket.comments.select_related("author")
    return JsonResponse([comment_dict(c) for c in comments], safe=False)
```

**Before production**
- `DEBUG = True` and `ALLOWED_HOSTS = []` are hard-coded.
- `SECRET_KEY` has a fallback value in the source code.
- No CORS setup. In production, serve the built frontend and proxy `/api` and `/ws` from the same origin, with a fallback to `index.html` for page routes. `proxy.conf.json` only applies to the dev server.
- Email is configured for the console only, and nothing sends email.

**Other limitations**
- Changes made in the Django admin do not send notifications.
- Scanned (image-only) PDFs are not supported, and single documents cannot be deleted.
- The backend has no automated tests. The frontend has 3, of which 1 fails: `app.spec.ts` still expects the Angular starter heading "Hello, frontend".
- The ticket list and detail pages load all your tickets and filter in the browser, which will slow down as data grows.
- Ticket rules are written twice (Django and aiohttp), so change both together.
