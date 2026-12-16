output "user_pool_id" {
  description = "Id of the User Pool. Goes into COGNITO_USER_POOL_ID."
  value       = module.cognito.user_pool_id
}

output "client_id" {
  description = "Id of the web app client. Goes into COGNITO_CLIENT_ID and VITE_COGNITO_CLIENT_ID."
  value       = module.cognito.client_id
}

output "issuer" {
  description = "Issuer of the tokens (authority URL). Goes into VITE_COGNITO_AUTHORITY."
  value       = module.cognito.issuer
}

output "managed_login_domain_url" {
  description = "URL of the Managed Login domain. Goes into VITE_COGNITO_DOMAIN."
  value       = module.cognito.domain_url
}
