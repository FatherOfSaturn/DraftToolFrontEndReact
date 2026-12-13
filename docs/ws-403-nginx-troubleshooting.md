# WebSocket 403 on dev.pyramiddraft.xyz — findings and fix

## Answering the questions

1. **Was there a `location /ws/` block?** No. The live nginx config is
   `/home/ec2-user/nginx-letsEncrypt.conf`, bind-mounted into the frontend
   container by `src/main/docker/docker-compose.yml`. It contains only
   `location /` and `location /api/`. A checked-in template exists at
   `src/main/docker/nginx-letsEncrypt.conf`, but it has the same gap and is
   outdated (`root .../html/browser`, single `pyramiddraft.xyz` server). The
   frontend image's own `/etc/nginx/conf.d/default.conf` is overridden by the
   bind mount, so the `location /ws/` block in `DraftToolFrontEndReact/nginx.conf`
   is never used on the server.
2. **What does `location /` do?** `try_files $uri $uri/ /index.html`. `/ws/lobbies`
   has no file, so it falls back to the SPA: the browser receives an HTTP 200
   with `text/html`, never a 101 upgrade. That surfaces as a failed handshake and
   `code=1006` in the browser. Any 403 seen in DevTools is not from nginx's `/`.
3. **Is `backend:8080` reachable?** Yes. `front` and `back` share
   `internal_network`, which is why `/api/` proxying already works. The backend
   container is named `backend`, so `http://backend:8080` is valid from nginx.
4. **Where is the config loaded from?** Bind-mounted from the host
   (`/home/ec2-user/nginx-letsEncrypt.conf`). Editing that file and running
   `nginx -s reload` (or restarting the `frontend` container) is enough — no
   image rebuild.
5. **Does the backend log show the rejection?** Expect **no**
   `WARN ... Rejected lobby-directory WebSocket upgrade` line. `WsOriginPolicy`
   logs a warning for every origin rejection, and the directory upgrade check
   logs `Rejected lobby-directory WebSocket upgrade: ...`. With the missing
   `location /ws/`, the request never reaches Quarkus.

## Production/dev origin check (separate issue)

The backend's `lobby.ws.allowed-origins` is **not** same-origin tolerant. Its
comment says there is no same-origin inference: behind the TLS-terminating proxy
the HTTP upgrade arrives on plain HTTP port 80, so an implicit same-origin
comparison cannot match `https://dev.pyramiddraft.xyz` anyway.

`docker-compose.yml` passes only `MONGO_CONNECTION`, `APP_JWT_SECRET`, and
`QUARKUS_PROFILE=prod`, so `LOBBY_WS_ALLOWED_ORIGINS` is unset and the allowlist
is empty. Confirm the running container actually has it:

```bash
docker inspect backend --format '{{json .Config.Env}}' | tr ',' '\n' | grep LOBBY
```

If it is missing, add it to the `back` service (or a `.env` consumed by compose):

```yaml
    environment:
      - LOBBY_WS_ALLOWED_ORIGINS=https://dev.pyramiddraft.xyz
```

`LOBBY_WS_ALLOWED_ORIGINS` is read at startup, so recreate the container after
changing it (`docker compose up -d back`).

## Host nginx fix

On the host, edit `/home/ec2-user/nginx-letsEncrypt.conf` and add this next to
`location /api/` in the `443` server block:

```nginx
    location /ws/ {
        proxy_pass http://backend:8080/ws/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
    }
```

Then:

```bash
docker exec frontend nginx -t && docker exec frontend nginx -s reload
```

`proxy_pass` keeps the `/ws/` suffix so the backend still sees
`/ws/lobbies` and `/ws/lobby/{code}`.

## Verify

```bash
curl -i -N \
  -H "Connection: Upgrade" \
  -H "Upgrade: websocket" \
  -H "Sec-WebSocket-Version: 13" \
  -H "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==" \
  -H "Origin: https://dev.pyramiddraft.xyz" \
  https://dev.pyramiddraft.xyz/ws/lobbies
```

- `101 Switching Protocols` — nginx is proxying.
- `403` with an `x-...`/Quarkus error body and `WARN ... Rejected
  lobby-directory WebSocket upgrade` in `docker logs backend` — nginx is fine;
  fix `LOBBY_WS_ALLOWED_ORIGINS`.
- HTML body — the host config was not reloaded or the block is in the wrong
  server block.

Then load `https://dev.pyramiddraft.xyz/active-lobbies?eruda=1` and confirm the
debug console shows `[ws] open wss://dev.pyramiddraft.xyz/ws/lobbies`.
