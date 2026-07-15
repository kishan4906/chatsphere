# ChatSphere

A real-time messaging app: 1-on-1 DMs and group rooms, built with Socket.io.
Presence (online/offline), typing indicators, read receipts, file/image
sharing, and in-app notifications — all live, no page refresh needed.

## Stack

- **API**: Node.js + Express + MongoDB (Mongoose)
- **Real-time**: Socket.io, attached to the same HTTP server as the REST API
- **Auth**: JWT — verified once at the REST login AND again at the socket
  handshake (so the WebSocket connection has its own verified identity)
- **File uploads**: Multer (local disk storage for dev; swappable for
  S3/Cloudinary later without touching route logic)
- **Frontend**: React + Socket.io-client

## Why REST for some things and sockets for others?

- **REST**: login/register, fetching room list, fetching message history
  (paginated), file upload. These are one-shot request/response operations
  that benefit from normal HTTP semantics (status codes, retries, caching).
- **Sockets**: sending a message, typing indicators, presence, read
  receipts. These are *live* events that need to reach other connected
  users immediately, with no polling.

Mixing these up is a common mistake — e.g. trying to fetch chat history
*through* a socket event turns pagination into a mess. Keep the boundary
clean: REST for "give me data," sockets for "tell everyone something just
happened."

## How rooms + DMs share one code path

A DM is modeled as a `Room` with `type: "dm"` and exactly 2 members — same
schema as a group room. Both broadcast the same way:
`io.to(roomId).emit(...)`. This means there's no special-cased "send a DM"
vs "send a group message" logic anywhere in the codebase — one message
handler serves both.

To prevent duplicate DM rooms between the same two people, DMs get a
deterministic `dmKey` (sorted user IDs joined together) with a unique index
— calling "start a DM" twice between the same pair just returns the
existing room instead of creating a second one.

## Handling rooms created mid-session

If someone starts a DM/group with you while you're already connected, your
socket wasn't in that room's channel at connect-time. The server emits a
`room:created` event to your personal `user:<id>` channel; your client
responds by asking the socket to join that room's channel immediately —
no reconnect needed. Worth understanding this flow if asked about
real-time edge cases in an interview.

## Setup

```bash
# 1. Start MongoDB (if not already running)
docker run -d -p 27017:27017 --name cs-mongo mongo:7

# 2. Backend
cd backend
cp .env.example .env
npm install
npm run start        # http://localhost:5001
node src/seed.js     # creates alice@chat.local / bob@chat.local (password123)

# 3. Frontend
cd ../frontend
npm install
npm run dev           # http://localhost:5173
```

To test DMs/presence properly, open **two browser windows** (one normal,
one incognito) and log in as `alice@chat.local` and `bob@chat.local` in
each — you'll see real-time presence, typing, and messages flow between
them.

## What's built vs. what's next

**Built**: full backend (auth, rooms, DMs, messages with pagination, file
upload, notifications) and the complete Socket.io real-time layer
(presence, messaging, typing, read receipts, dynamic room joining) — plus
a working React frontend wired up to all of it.

**Known limitation**: notifications are in-app only, not OS-level push
(that needs service workers + a push provider like FCM, which is a
separate project in its own right).

**Good next steps**:
1. Message search within a room
2. Message editing/deletion
3. Group room admin controls (add/remove members, rename)
4. Deploy (Render/Railway for the API+sockets, Mongo Atlas for the DB —
   note Socket.io needs "sticky sessions" if you ever scale to multiple
   server instances behind a load balancer, since a client's socket must
   keep hitting the same server process)

## Interview talking points

- Explain the REST-vs-socket boundary and why mixing them is a mistake
- Walk through how DMs and group rooms share one broadcast code path via
  Socket.io's room concept, keyed by a deterministic `dmKey` for DMs
- Discuss the presence-tracking approach: an in-memory `Map` of userId ->
  open socket count, so a user isn't marked offline just because they
  closed one of several open tabs
- Be ready to discuss what "sticky sessions" means and why it matters if
  this were ever horizontally scaled — Socket.io connections are stateful
  and tied to a specific server process, unlike stateless REST requests
