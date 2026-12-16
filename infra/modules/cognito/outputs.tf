output "user_pool_id" {
  description = "Id of the User Pool."
  value       = aws_cognito_user_pool.this.id
}

output "client_id" {
  description = "Id of the public web app client."
  value       = aws_cognito_user_pool_client.web.id
}

output "issuer" {
  description = "Issuer of the User Pool's tokens (the OIDC authority URL)."
  value       = "https://${aws_cognito_user_pool.this.endpoint}"
}

output "domain_url" {
  description = "URL of the Managed Login domain."
  value       = "https://${aws_cognito_user_pool_domain.login.domain}.auth.${data.aws_region.current.region}.amazoncognito.com"
}
