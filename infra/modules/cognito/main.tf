data "aws_region" "current" {}

resource "aws_cognito_user_pool" "this" {
  name = var.name

  # The only copy of the Users' accounts: AWS refuses to delete the pool while this is on.
  deletion_protection = "ACTIVE"

  # The email is the username, and Cognito's default email sends a code to verify it.
  username_attributes      = ["email"]
  auto_verified_attributes = ["email"]

  # Ana@x.com and ana@x.com are one User. Fixed at creation: changing it replaces the pool.
  username_configuration {
    case_sensitive = false
  }

  # Anyone may sign up.
  admin_create_user_config {
    allow_admin_create_user_only = false
  }

  # No password_policy and no email_configuration: Cognito's defaults apply.
}

resource "aws_cognito_user_pool_client" "web" {
  name         = "${var.name}-web"
  user_pool_id = aws_cognito_user_pool.this.id

  # A public client: the browser cannot keep a secret, so it uses PKCE instead.
  generate_secret = false

  allowed_oauth_flows_user_pool_client = true
  allowed_oauth_flows                  = ["code"]
  allowed_oauth_scopes                 = ["openid", "email", "profile"]
  supported_identity_providers         = ["COGNITO"]

  callback_urls = var.callback_urls
  logout_urls   = var.logout_urls

  # Logging in with an unknown email fails like a wrong password does.
  prevent_user_existence_errors = "ENABLED"

  # No token validity settings: Cognito's defaults apply (access and ID 1 h, refresh 30 days).
}

resource "aws_cognito_user_pool_domain" "login" {
  domain                = var.domain_prefix
  user_pool_id          = aws_cognito_user_pool.this.id
  managed_login_version = 2
}

# Managed Login version 2 shows a client's pages only once it has a branding style.
resource "aws_cognito_managed_login_branding" "web" {
  user_pool_id = aws_cognito_user_pool.this.id
  client_id    = aws_cognito_user_pool_client.web.id

  use_cognito_provided_values = true
}
