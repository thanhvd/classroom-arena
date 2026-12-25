# Deploy: https://lenbang.thanhvu.work

```
push main --> GitHub Actions (.github/workflows/ci.yml: typecheck, test, e2e -> deploy)
                 | ssh thanhvd@15.235.167.42 <sha>   (deploy key = forced command)
                 v
           ~/deploy/classroom-arena/scripts/auto-deploy.sh
           flock -> git fetch + merge --ff-only origin/main -> npm ci (nếu lock đổi)
           -> scripts/deploy.sh (npm test -> build -> rsync vào deploy/www -> compose up) -> --check HTTPS
                 v
Internet --> nginx-proxy-manager (:80/:443, TLS) --proxy-net--> container `lenbang`:80 --> deploy/www/ (read-only)
```

- **Tự động:** push vào `main`; deploy chỉ chạy khi CI xanh. Xem tab **Actions**.
- **Bấm tay:** Actions → workflow deploy → **Run workflow**.
- **Trên server:** `~/deploy/classroom-arena/scripts/auto-deploy.sh` (log: `~/deploy/auto-deploy-classroom-arena.log`).
- **Kiểm tra:** `scripts/deploy.sh --check https://lenbang.thanhvu.work`.
- `~/deploy/classroom-arena` là bản clone chỉ để deploy: không sửa file trong đó (có thay đổi cục bộ thì auto-deploy từ chối).
- Build/test lỗi: dừng trước rsync, site giữ nguyên. Rollback: `git -C ~/deploy/classroom-arena reset --hard <sha>` rồi `scripts/deploy.sh` (lần push sau sẽ fast-forward lại nếu main không bị viết lại).

Secret GitHub: `DEPLOY_SSH_KEY` (private key, bản gốc ở `~/.ssh/deploy-keys/classroom-arena` trên server) và `DEPLOY_KNOWN_HOSTS` (`ssh-keyscan -t ed25519 15.235.167.42`). Server: dòng `command="/home/thanhvd/deploy/classroom-arena/scripts/auto-deploy.sh",restrict ssh-ed25519 … classroom-arena-deploy` trong `~/.ssh/authorized_keys`.
