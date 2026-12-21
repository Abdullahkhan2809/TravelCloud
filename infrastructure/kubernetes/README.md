# Local Kubernetes (kind)

Needs Docker Desktop, `kind`, `kubectl`, Node.js and Bash (Git Bash on Windows). Run from the repo root:

```bash
docker compose -f infrastructure/docker/compose.yaml stop   # optional, frees memory; keeps its data
scripts/k8s-up.sh                                           # build, create cluster, deploy
scripts/k8s-smoke.sh                                        # check it
```

Then open http://localhost:8080. Run `scripts/k8s-up.sh` again after a code change.

| Path | What it holds |
|---|---|
| `kind-config.yaml` | One-node cluster; localhost:8080 maps to NodePort 30080 |
| `base/` | Namespaces, PostgreSQL, Redis, migration Job, services, web |
| `overlays/local/` | NodePort for the web app, secrets from `.env.postgres` and `.env.app` |

- `travelcloud` namespace: the applications. `data` namespace: PostgreSQL and Redis.
- The two env files are created with random values on the first run and are gitignored.
  `POSTGRES_PASSWORD` only takes effect on an empty volume, so do not change it later.
- This database is separate from the Compose one and starts empty.

```bash
kubectl config use-context kind-travelcloud
kubectl get pods -n travelcloud
kubectl logs -n travelcloud deploy/booking-service
kubectl logs -n travelcloud job/db-migrate --all-containers
kind delete cluster --name travelcloud                      # removes the cluster and its data
```
