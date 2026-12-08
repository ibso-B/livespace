# Livespace: Project Overview and Round 1 Spec

> Read this first. It explains what we are building, how it must behave, and exactly what is in scope for Round 1.

## 1. What is Livespace?

Livespace is a **real-time collaborative whiteboard**. Several people open the same room, draw on one shared canvas, and see each other's strokes appear instantly, like Miro or Excalidraw in a simple form.

Long-term, Livespace will grow into a full collaboration tool (see section 10), but we build it in rounds so there is always a working product.

## 2. Round 1 goal

> **Two or more people open the same room link, draw on a canvas, and see each other's drawing live. A person who joins late sees everything already drawn.**

That is the whole of Round 1. If this works smoothly, Round 1 is done.

### In scope (Round 1)

- A drawing canvas in the browser
- Freehand pen tool, color picker, brush size, and eraser
- Clear canvas button
- Rooms: a room is identified by an ID in the URL (`/room/abc123`)
- Real-time sync of strokes between everyone in the same room
- Late joiners receive the full current drawing
- Reconnect handling: if the connection drops, the client reconnects and re-syncs
- Show how many people are currently in the room

### Out of scope (Round 1): do not build these yet

- Login / accounts / permissions
- Shapes, text, sticky notes, images
- Undo / redo
- Live cursors of other users (planned for Round 2)
- Database / saving between server restarts
- Offline editing
- Export (PNG/PDF)

Keeping Round 1 small is deliberate. Please resist adding extras until it is solid.

## 3. The user flow

```
1. User opens the app  ->  Home page with a "Create room" button
2. User clicks "Create room"  ->  app generates a room ID  ->  goes to /room/<id>
3. User shares the URL with a friend
4. Friend opens the URL  ->  joins the same room
5. Anyone draws  ->  everyone in the room sees it live
6. Someone joins late  ->  receives all existing strokes and sees the full drawing
7. Someone clicks "Clear"  ->  canvas clears for everyone
8. Someone closes the tab  ->  the user count updates for the others
```

## 4. How it must behave (rules)

1. **Drawing must feel instant locally.** The user's own stroke is drawn immediately on their screen. Do not wait for the server to confirm it.
2. **Others see it with minimal delay.** Strokes are sent while drawing (in small chunks), not only when the mouse is released.
3. **Order matters.** Strokes are drawn in the order they were created. The server assigns the final order.
4. **Everyone ends up with the same canvas.** After any sequence of actions, all clients must show an identical drawing.
5. **The eraser is a stroke.** It is saved and synced like a normal stroke (drawn in the background color or using destination-out), so erasing also syncs live.
6. **Clear removes everything for everyone.** It also empties the server's stored strokes for that room.
7. **Late joiners get the full history** before they see new live strokes.
8. **Disconnects are normal.** On reconnect, the client rejoins the room and fetches the current state again instead of trying to patch its old state.
9. **Rooms are isolated.** Events from one room are never delivered to another.
10. **Empty rooms are cleaned up** after everyone leaves (after a short delay, for example 10 minutes), so the server memory does not grow forever.

## 5. Architecture (Round 1)

```
 Browser A (React + Canvas)                 Browser B (React + Canvas)
        |                                            |
        |  WebSocket (Socket.IO)                     |
        +----------------------+---------------------+
                               |
                      Node.js server (TypeScript)
                       - rooms (in-memory)
                       - stroke list per room
                       - broadcast to room members
```

- **Frontend:** React + TypeScript + Vite, drawing on an HTML `<canvas>`.
- **Server:** Node.js + TypeScript + Socket.IO. Socket.IO gives us rooms and automatic reconnection out of the box.
- **State:** held in memory on the server (a `Map<roomId, Stroke[]>`). No database in Round 1.
- **Shared types:** `packages/shared` holds the event names and TypeScript types, so frontend and backend always agree.

> Decision to confirm together: we use a simple event-relay model for Round 1 because strokes only get added or cleared, so conflicts are not a problem. In a later round we may move to **Yjs (CRDT)** when we add editing of existing objects, undo, and offline support.

## 6. Data model

A drawing is a list of **strokes**. A stroke is a list of points plus style.

```ts
type Point = { x: number; y: number };

type Stroke = {
  id: string;          // unique id (client-generated, e.g. nanoid)
  userId: string;      // who drew it (random id per browser session for now)
  tool: "pen" | "eraser";
  color: string;       // e.g. "#1e1e1e"
  size: number;        // brush width in pixels
  points: Point[];     // coordinates (see "Coordinates" below)
};
```

**Coordinates:** screens have different sizes. Store points in a **fixed logical canvas size** (for example 1600 x 900) and scale to the actual screen when rendering. Otherwise a stroke would appear in different places for different users.

## 7. Events (the contract between frontend and server)

These live in `packages/shared/src/events.ts`. This is the most important agreement between the two of us. Change it only after discussing it.

### Client to server

| Event | Payload | Meaning |
|---|---|---|
| `room:join` | `{ roomId, userId }` | I want to join this room |
| `stroke:start` | `{ roomId, stroke }` | I started a stroke (first point included) |
| `stroke:points` | `{ roomId, strokeId, points }` | More points were added to my current stroke |
| `stroke:end` | `{ roomId, strokeId }` | I finished the stroke |
| `canvas:clear` | `{ roomId }` | Clear the canvas for everyone |

### Server to client

| Event | Payload | Meaning |
|---|---|---|
| `room:state` | `{ strokes, userCount }` | Full current drawing, sent to a user right after joining |
| `stroke:start` | `{ stroke }` | Someone else started a stroke |
| `stroke:points` | `{ strokeId, points }` | Someone else added points |
| `stroke:end` | `{ strokeId }` | Someone else finished a stroke |
| `canvas:clear` | `{}` | The canvas was cleared |
| `room:users` | `{ userCount }` | The number of people in the room changed |

The server relays `stroke:*` events to everyone else in the room (not back to the sender) and appends the data to that room's stroke list.

## 8. Sequence: two users drawing

```
Alice                    Server                     Bob
  |-- room:join -------->|                           |
  |<-- room:state -------|                           |
  |                      |<-------- room:join -------|
  |                      |-------- room:state ------>|
  |<-- room:users -------|-------- room:users ------>|
  |                      |                           |
  |-- stroke:start ----->|-- stroke:start ---------->|  (Bob sees it begin)
  |-- stroke:points ---->|-- stroke:points --------->|  (repeats while drawing)
  |-- stroke:end ------->|-- stroke:end ------------>|
```

## 9. Work split and folder map

Both of us write TypeScript. Suggested split for Round 1:

| Area | Folder | Owner |
|---|---|---|
| Canvas UI, tools, rendering, pages | `apps/web` | Person A |
| Socket server, rooms, in-memory state | `apps/server` | Person B |
| Event names and types (agree together) | `packages/shared` | Both |

Suggested order of work:

1. **Together (about 30 minutes):** agree on `packages/shared/src/events.ts` and the `Stroke` type from sections 6 and 7.
2. **In parallel:** A builds the canvas and local drawing (no network needed). B builds the server that joins rooms and relays events.
3. **Integrate:** connect the frontend to the server. Test with two browser windows.
4. **Polish:** reconnect handling, late join, clear, user count.

Tip: A can test the UI with a mock socket before B's server is ready. B can test the server with a small script that sends fake strokes.

## 10. Roadmap (later rounds, not now)

- **Round 2:** live cursors and presence (names/colors), shapes, undo/redo
- **Round 3:** accounts, saved boards, share links with roles (owner/editor/viewer)
- **Round 4:** move sync to Yjs (CRDT), database persistence, offline support
- **Round 5:** scaling (Redis), load testing, export, AI helper, polish and demo video

## 11. Definition of done for Round 1

- [ ] Two browsers in the same room see each other's strokes in near real time
- [ ] A third browser joining late sees the full drawing
- [ ] Pen, color, size, eraser, and clear all work and sync
- [ ] Refreshing a tab rejoins the room and restores the drawing from the server
- [ ] Turning Wi-Fi off and on reconnects and re-syncs without a page refresh
- [ ] Two different rooms never see each other's drawing
- [ ] User count shows correctly and updates when someone leaves
- [ ] The README explains how to run the project locally

## 12. Working agreements

- `main` always works. Use feature branches and pull requests, and review each other's PRs.
- Branch names: `feat/canvas-drawing`, `feat/socket-rooms`, and so on.
- Commit messages: `feat: ...`, `fix: ...`, `docs: ...`, `chore: ...`
- Changes to the event contract go through a PR that both of us approve.
- Record important decisions in `docs/decisions.md` (date, decision, why).
- Short sync (15 minutes) two or three times a week, and say early when you are blocked.
