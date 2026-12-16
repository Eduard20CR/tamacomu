terraform {
  required_version = "~> 1.17.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.75"
    }
  }

  # The state stays on the User's machine, outside the repo. Its path is given
  # at init: terraform init -backend-config="path=<file outside the repo>".
  backend "local" {}
}

provider "aws" {
  region = "us-east-1"

  default_tags {
    tags = {
      Project = "tamagumi"
    }
  }
}
