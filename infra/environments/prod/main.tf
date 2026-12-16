terraform {
  required_version = "~> 1.17.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.75"
    }
  }

  # The bucket name holds the account id, so it is given at init:
  # terraform init -backend-config="bucket=<state_bucket_name>".
  backend "s3" {
    key          = "prod/terraform.tfstate"
    region       = "us-east-1"
    encrypt      = true
    use_lockfile = true
  }
}

provider "aws" {
  region = "us-east-1"

  default_tags {
    tags = {
      Project = "tamagumi"
    }
  }
}

module "cognito" {
  source = "../../modules/cognito"

  name          = "tamagumi"
  domain_prefix = "tamagumi"
  callback_urls = var.callback_urls
  logout_urls   = var.logout_urls
}
