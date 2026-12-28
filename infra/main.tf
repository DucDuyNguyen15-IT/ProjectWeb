# AWS for GradStudio, Singapore. See infra/README.md before running anything here.
terraform {
  required_version = ">= 1.9"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region  = "ap-southeast-1"
  profile = var.profile
  default_tags {
    tags = { Project = "gradstudio" }
  }
}

variable "profile" {
  description = "AWS CLI profile that may create these resources."
  type        = string
  default     = "default"
}

# The Express server's own user: only what the policies below allow. Its access key is made by hand (README),
# so the secret never enters the Terraform state.
resource "aws_iam_user" "server" {
  name = "gradstudio-server"
}
