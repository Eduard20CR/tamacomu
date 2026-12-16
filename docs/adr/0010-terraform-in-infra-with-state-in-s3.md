# Terraform in `infra/`, with its state in S3 locked by `use_lockfile`

The AWS infrastructure is Terraform code in `infra/`: `bootstrap/` creates the S3 bucket that holds the Terraform state, `environments/<environment>/` holds each environment and `modules/` the pieces they share. The bootstrap is applied by hand by the User, and its own state is a local file the User keeps outside the repo, because it cannot live in the bucket it creates. There is one environment, `prod`, and local development uses it too (for example its Cognito User Pool), so there is no `dev`. Each environment keeps its state in the bucket under its own key, locked with S3's native lock file (`use_lockfile = true`) instead of a DynamoDB table. Everything is in `us-east-1` and tagged `Project = tamagumi`. We chose this because one User with one environment needs nothing more: native S3 locking is stable since Terraform 1.11 and removes a table to create and pay for.

## Consequences

- The bootstrap's state is not in git or in S3. If the User loses it, the bucket must be imported into a new state with `terraform import`.
- Local development and production share the same AWS resources, so a mistake while developing reaches production. We accept that for a game with one User; a second environment would be a new ADR.
- The state bucket is versioned, encrypted and private, and Terraform refuses to destroy it (`prevent_destroy`).
- The Terraform version and the AWS provider version are pinned and each configuration commits its `.terraform.lock.hcl`, so every run uses the same provider build.
