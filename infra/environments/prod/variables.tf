variable "callback_urls" {
  description = "URLs Cognito may send the User back to after logging in."
  type        = list(string)
  default     = ["http://localhost:5173/auth/callback"]
}

variable "logout_urls" {
  description = "URLs Cognito may send the User back to after logging out."
  type        = list(string)
  default     = ["http://localhost:5173/"]
}
