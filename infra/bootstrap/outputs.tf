output "state_bucket_name" {
  description = "Name of the S3 bucket that holds the Terraform state of every environment."
  value       = aws_s3_bucket.tfstate.bucket
}
