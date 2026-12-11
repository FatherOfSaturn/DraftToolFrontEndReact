# Lobby backend handoff (frontend integration)

This frontend now uses the real lobby contract described in the backend's
`docs/lobby-realtime-api.md`:

- `GET /lobby` for the public directory and `/ws/lobbies` for live updates.
- `POST /lobby/{code}/join` for real joins, including private passkeys.
- `POST /lobby/{code}/ws-ticket` plus `/ws/lobby/{code}` for per-lobby state,
  presence, and close/removal events.
- REST polling only as a fallback when the WebSocket cannot connect.
- The Active Lobbies browser saves the returned player token and routes into the
  existing setup-page lobby view.

Two backend changes are needed for the full experience. Both are additive and
backwards compatible.

---

## 1. Add cube metadata to `LobbySummary`

The browser currently shows an `Unnamed Cube` placeholder for real lobbies
because `LobbySummary` omits the lobby config. The frontend already reads
`cubeName`, falls back to `cubeID`, then falls back to `Unnamed Cube`.

### Required: expose `cubeID`

The lobby config already contains a validated `cubeID` (see
`LobbyService.startGame`). Add it to the public summary.

`src/main/java/org/magic/lobbyService/api/LobbySummary.java` (add
`import java.util.Map;`):

```java
@JsonPropertyOrder({ "lobbyCode", "draftType", "cubeID", "cubeName",
                     "creatorDisplayName", "privateLobby", "currentPlayers",
                     "minPlayers", "maxPlayers", "vacantSlots", "status",
                     "createdAt" })
public record LobbySummary(
        @JsonProperty("lobbyCode") String lobbyCode,
        @JsonProperty("draftType") String draftType,
        @JsonProperty("cubeID") String cubeID,
        @JsonProperty("cubeName") String cubeName,
        @JsonProperty("creatorDisplayName") String creatorDisplayName,
        @JsonProperty("privateLobby") boolean privateLobby,
        @JsonProperty("currentPlayers") int currentPlayers,
        @JsonProperty("minPlayers") int minPlayers,
        @JsonProperty("maxPlayers") int maxPlayers,
        @JsonProperty("vacantSlots") int vacantSlots,
        @JsonProperty("status") LobbyStatus status,
        @JsonProperty("createdAt") Instant createdAt) {

    public static LobbySummary from(final Lobby lobby) {
        // ... existing player/creator logic ...

        Map<String, Object> config = lobby.getConfig() == null
                ? Map.of()
                : lobby.getConfig();
        String cubeID = stringValue(config.get("cubeID"));
        String cubeName = stringValue(config.get("cubeName"));

        return new LobbySummary(
                lobby.getLobbyCode(),
                lobby.getDraftType(),
                cubeID,
                cubeName,
                creatorDisplayName,
                lobby.isPrivateLobby(),
                currentPlayers,
                lobby.getMinPlayers(),
                lobby.getMaxPlayers(),
                Math.max(0, lobby.getMaxPlayers() - currentPlayers),
                lobby.getStatus(),
                lobby.getCreatedAt());
    }

    private static String stringValue(final Object value) {
        return value instanceof String text && !text.isBlank() ? text : null;
    }
}
```

### Preferred: also expose a human-readable `cubeName`

`cubeID` is safe and immediate because it is already stored on the lobby.
`cubeName` is optional and may be `null` until there is a name source.

Recommended sources, in order:

1. A client-supplied `config.cubeName` (the frontend does not send one today, so
   this becomes useful if a cube-name field is added to lobby creation).
2. Cube metadata already resolved by the backend when a cube is downloaded.
3. `null` — do not perform an external CubeCobra lookup for every directory
   list or every directory event.

Example summary JSON:

```json
{
  "lobbyCode": "ABCD2345",
  "draftType": "classic",
  "cubeID": "innistrad-remastered",
  "cubeName": "Innistrad Remastered",
  "creatorDisplayName": "VoidWalker_99",
  "privateLobby": false,
  "currentPlayers": 6,
  "minPlayers": 4,
  "maxPlayers": 8,
  "vacantSlots": 2,
  "status": "WAITING",
  "createdAt": "2026-06-01T18:04:00Z"
}
```

No WebSocket DTO change is needed: `LobbyDirectoryHub` reuses `LobbySummary`, so
REST `GET /lobby`, `lobby.directory.snapshot`, and
`lobby.directory.upsert` all pick up the new fields automatically. Update the
backend's `docs/lobby-realtime-api.md` example to match.

---

## 2. Allow the frontend dev origin to open WebSockets

The per-lobby socket validates `Origin`. The backend dev profile currently
allows only `http://localhost:3000` and `http://localhost:5173`, while this
frontend runs on port `5180`.

`src/main/resources/application.properties`:

```properties
%dev.lobby.ws.allowed-origins=http://localhost:3000,http://localhost:5173,http://localhost:5180
```

If you run the frontend from a different hostname, port, or tailnet URL, either
add it to that dev property or override the environment variable:

```bash
LOBBY_WS_ALLOWED_ORIGINS=http://localhost:5180,http://your-dev-host:5180
```

The same origin list applies to `/ws/lobbies` and `/ws/lobby/{code}`.

In development the frontend proxies `/ws` through Vite to
`http://localhost:8080`, but it preserves the browser `Origin` header, so the
allowlist still needs the frontend origin.

For REST calls made directly from a non-proxied dev origin, confirm Quarkus CORS
also permits that origin if you tighten `quarkus.http.cors.origins`. Production
is same-origin behind the frontend nginx, which now proxies `/ws/` to the
backend with the required upgrade headers.

---

## 3. Contract checklist the frontend depends on

- `GET /lobby?draftType=&availableOnly=true&limit=100` returns an array of
  `LobbySummary`, newest first. Status must be serializable as `WAITING`.
- `POST /lobby/{code}/join` accepts
  `{ accountID?, displayName, passkey? }` and returns
  `{ lobby, playerToken }`.
  - `403` missing/incorrect passkey (the frontend prompts for a passkey).
  - `409` already in lobby, duplicate display name, full, or no longer
    accepting joins (the frontend shows a specific message).
  - `404` missing lobby.
- Host leave deletes the lobby; the frontend treats `lobby.closed` as final.
- `POST /lobby/{code}/ws-ticket` returns
  `{ ticket, expiresAt, websocketPath }`; the frontend requests a fresh ticket
  for every connect and reconnect.
- `/ws/lobbies` is public and sends `lobby.directory.snapshot`,
  `lobby.directory.upsert`, and `lobby.directory.removed`.
- `/ws/lobby/{code}` sends `lobby.snapshot`, `lobby.updated`,
  `lobby.presence`, `lobby.closed`, `lobby.removed`, and `error`, including
  `hostSlotIndex` and `onlineSlots`.
- Close codes: `4001` retry once with a fresh ticket, `4003` removed (stop),
  `4004` closed (stop).

---

## 4. Suggested verification

1. Start the backend and confirm the directory:

   ```bash
   curl -s http://localhost:8080/lobby | jq
   ```

   A newly created lobby should include `cubeID` and, when available,
   `cubeName`.

2. Open `http://localhost:5180/active-lobbies`, create a lobby in another tab,
   and confirm it appears without a refresh and shows the cube name or cube ID.

3. Join a private lobby from the browser, confirm the passkey is required, and
   verify the route lands on the correct setup page with the lobby view open.

4. Leave as host and confirm the lobby disappears for every browser.

5. Join from two tabs, close one, and confirm the player's presence dot turns
   offline; kick a player and confirm that tab returns to the setup form.

---

## Frontend-side notes

- `VITE_API_BASE_URL` defaults to `http://localhost:8080`.
- `VITE_WS_BASE_URL` is optional. Empty means "use the page origin"; Vite and
  the production nginx config both forward `/ws` to the backend.
- `VITE_USE_MOCK_API=true` also mocks the lobby directory and per-lobby updates
  in memory, so the browser can be exercised without the backend.
