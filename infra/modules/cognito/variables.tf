variable "name" {
  description = "Name of the User Pool; its app client is named \"<name>-web\"."
  type        = string
}

variable "domain_prefix" {
  description = "Prefix of the Managed Login domain: https://<prefix>.auth.<region>.amazoncognito.com."
  type        = string
}

variable "callback_urls" {
  description = "URLs Cognito may send the User back to after logging in."
  type        = list(string)
}

variable "logout_urls" {
  description = "URLs Cognito may send the User back to after logging out."
  type        = list(string)
}
