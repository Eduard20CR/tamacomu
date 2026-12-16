# Infrastructure

Tamagumi's AWS infrastructure, as Terraform code ([ADR-0010](../docs/adr/0010-terraform-in-infra-with-state-in-s3.md)).

```
infra/
├── bootstrap/           the S3 bucket that holds the Terraform state of every environment
├── environments/
│   └── prod/            the only environment; local development also uses it
└── modules/
    └── cognito/         the User Pool, its web app client and its Managed Login domain
```

Every configuration works in `us-east-1` and tags each resource with `Project = tamagumi` through the AWS provider's `default_tags`. The Terraform version and the AWS provider version are pinned in each configuration, and its `.terraform.lock.hcl` is committed.

You need Terraform 1.17 and AWS credentials for Tamagumi's account. Only the User runs `terraform apply`.

## The bootstrap

`infra/bootstrap/` creates one S3 bucket, `tamagumi-tfstate-us-east-1-<account id>`:

| Setting | Value |
|---|---|
| Versioning | On, so an earlier state can be recovered |
| Encryption | SSE-S3 (AES256) |
| Public access block | All four settings on |
| `prevent_destroy` | On: Terraform refuses to destroy it |

### Where its state is kept

The bootstrap cannot keep its state in the bucket it creates, so it keeps it locally, in a file the User keeps **outside the repo** (for example `~/.tamagumi/bootstrap.tfstate`). Its `backend "local"` has no path: the path is given at `terraform init`, so the state is never written inside the repo. `.gitignore` also keeps every `*.tfstate`, `*.tfstate.*` and `.terraform/` out of git.

The state holds no secret, but without it Terraform no longer knows it manages the bucket. Back up the file; if it is lost, `terraform import` brings the bucket back into a new state.

### Apply it by hand

From the repo root:

```sh
mkdir -p ~/.tamagumi
cd infra/bootstrap
terraform init -backend-config="path=$HOME/.tamagumi/bootstrap.tfstate"
terraform plan
terraform apply
```

Note the `state_bucket_name` output. Later changes to the bootstrap are applied the same way, with the same state file.

Never destroy the bucket while an environment uses it: every state would be lost.

## How an environment uses the bucket

Each environment keeps its state in the bucket, under its own `key`, and locks it with S3's own lock file (`use_lockfile = true`), with no DynamoDB table:

```hcl
terraform {
  backend "s3" {
    key          = "prod/terraform.tfstate"
    region       = "us-east-1"
    encrypt      = true
    use_lockfile = true
  }
}
```

The bucket's name holds the account id, so it is not in the code: it is given at `terraform init`, from the bootstrap's `state_bucket_name` output. While a `plan` or `apply` runs, Terraform writes `prod/terraform.tfstate.tflock` next to the state, and a second run waits or fails instead of writing over it.

## The prod environment

`infra/environments/prod/` uses the `cognito` module to create:

| Resource | Settings |
|---|---|
| User Pool `tamagumi` | Sign up with email and password; the email is the username, is not case-sensitive and is verified with a code sent by Cognito's default email. Default password policy. `deletion_protection = "ACTIVE"`: AWS refuses to delete it |
| App client `tamagumi-web` | Public (no secret): authorization code flow with PKCE, scopes `openid email profile`. Default token lifetimes: access and ID 1 h, refresh 30 days |
| Managed Login domain | `https://tamagumi.auth.us-east-1.amazoncognito.com`, Managed Login version 2 with Cognito's default branding |

The callback and logout URLs are the `callback_urls` and `logout_urls` variables. Their defaults are the local web's, `http://localhost:5173/auth/callback` and `http://localhost:5173/`. To add production URLs later, set both lists in a `terraform.tfvars` in `infra/environments/prod/`, keeping the local ones.

### Apply it by hand

Apply the bootstrap first. Then, from the repo root:

```sh
cd infra/environments/prod
terraform init -backend-config="bucket=<state_bucket_name>"
terraform plan
terraform apply
terraform output
```

Check that the Managed Login page opens: `<managed_login_domain_url>/login?client_id=<client_id>&response_type=code&scope=openid+email+profile&redirect_uri=http%3A%2F%2Flocalhost%3A5173%2Fauth%2Fcallback`.

### Where each output goes

| Output | Variable | File |
|---|---|---|
| `user_pool_id` | `COGNITO_USER_POOL_ID` | `apps/api/.env` |
| `client_id` | `COGNITO_CLIENT_ID` | `apps/api/.env` |
| `client_id` | `VITE_COGNITO_CLIENT_ID` | `apps/web/.env` |
| `issuer` | `VITE_COGNITO_AUTHORITY` | `apps/web/.env` |
| `managed_login_domain_url` | `VITE_COGNITO_DOMAIN` | `apps/web/.env` |

`COGNITO_REGION` in `apps/api/.env` is `us-east-1`. None of these values is a secret: the client is public.
