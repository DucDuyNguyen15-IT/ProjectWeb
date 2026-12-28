# Checks that a new customer owns the e-mail address: Cognito sends a code, the server asks Cognito whether it is right.
# Accounts, passwords and roles stay in our own database. Cognito never receives the customer's password.
resource "aws_cognito_user_pool" "signup" {
  name = "gradstudio-signup"
  # No username_attributes: the server names every attempt with a random id, so an address is never "already used" here.
  user_pool_tier           = "LITE"
  auto_verified_attributes = ["email"]

  # Cognito's own sender: it is not held back by the SES sandbox, but has a small daily limit.
  email_configuration {
    email_sending_account = "COGNITO_DEFAULT"
  }
  verification_message_template {
    default_email_option = "CONFIRM_WITH_CODE"
    email_subject        = "Mã xác minh GradStudio"
    email_message        = "Mã xác minh e-mail của bạn tại GradStudio là {####}. Nếu bạn không yêu cầu mã này, hãy bỏ qua thư."
  }
}

resource "aws_cognito_user_pool_client" "server" {
  name                          = "gradstudio-server"
  user_pool_id                  = aws_cognito_user_pool.signup.id
  explicit_auth_flows           = ["ALLOW_REFRESH_TOKEN_AUTH"] # nobody signs in through Cognito
  prevent_user_existence_errors = "ENABLED"
}

output "cognito_client_id" {
  description = "COGNITO_CLIENT_ID in server/.env"
  value       = aws_cognito_user_pool_client.server.id
}
