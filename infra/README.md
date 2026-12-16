# Infrastructure

Tamagumi's AWS infrastructure, as Terraform code ([ADR-0010](../docs/adr/0010-terraform-in-infra-with-state-in-s3.md)).

```
infra/
├── bootstrap/           the S3 bucket that holds the Terraform state of every environment
├── environments/
│   └── prod/            the only environment; local development also uses it
└── modules/             pieces the environments share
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
    bucket       = "<state_bucket_name>"
    key          = "prod/terraform.tfstate"
    region       = "us-east-1"
    encrypt      = true
    use_lockfile = true
  }
}
```

While a `plan` or `apply` runs, Terraform writes `prod/terraform.tfstate.tflock` next to the state, and a second run waits or fails instead of writing over it. Then, from the environment's folder:

```sh
terraform init
terraform plan
terraform apply
```
