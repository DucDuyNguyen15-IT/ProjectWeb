# E-mail after a deposit: Express → SQS FIFO → Lambda → SES. FIFO, so the same payment is queued once.
variable "mail_from" {
  description = "Sender address, already verified in SES. Kept in terraform.tfvars, which is not in git."
  type        = string
}

resource "aws_sqs_queue" "mail_failed" {
  name                      = "gradstudio-mail-failed.fifo"
  fifo_queue                = true
  message_retention_seconds = 1209600 # 14 days to look at it
}

resource "aws_sqs_queue" "mail" {
  name                       = "gradstudio-mail.fifo"
  fifo_queue                 = true
  visibility_timeout_seconds = 90 # 6 × the Lambda timeout, as AWS advises
  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.mail_failed.arn
    maxReceiveCount     = 3
  })
}

# The server may only put messages in.
resource "aws_iam_user_policy" "mail" {
  name = "queue-mail"
  user = aws_iam_user.server.name
  policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Action = "sqs:SendMessage", Resource = aws_sqs_queue.mail.arn }]
  })
}

data "archive_file" "mailer" {
  type        = "zip"
  source_file = "${path.module}/mailer/index.mjs"
  output_path = "${path.module}/.terraform/mailer.zip"
}

resource "aws_cloudwatch_log_group" "mailer" {
  name              = "/aws/lambda/gradstudio-mailer"
  retention_in_days = 14
}

resource "aws_iam_role" "mailer" {
  name = "gradstudio-mailer"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Action = "sts:AssumeRole", Principal = { Service = "lambda.amazonaws.com" } }]
  })
}

resource "aws_iam_role_policy" "mailer" {
  name = "read-queue-send-mail"
  role = aws_iam_role.mailer.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["sqs:ReceiveMessage", "sqs:DeleteMessage", "sqs:GetQueueAttributes"]
        Resource = aws_sqs_queue.mail.arn
      },
      {
        Effect   = "Allow"
        Action   = ["logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "${aws_cloudwatch_log_group.mailer.arn}:*"
      },
      {
        # Any recipient, but only from our sender.
        Effect    = "Allow"
        Action    = "ses:SendEmail"
        Resource  = "*"
        Condition = { StringEquals = { "ses:FromAddress" = var.mail_from } }
      },
    ]
  })
}

resource "aws_lambda_function" "mailer" {
  function_name    = "gradstudio-mailer"
  role             = aws_iam_role.mailer.arn
  runtime          = "nodejs22.x"
  handler          = "index.handler"
  filename         = data.archive_file.mailer.output_path
  source_code_hash = data.archive_file.mailer.output_base64sha256
  timeout          = 15
  environment {
    variables = { MAIL_FROM = var.mail_from }
  }
  depends_on = [aws_cloudwatch_log_group.mailer, aws_iam_role_policy.mailer]
}

resource "aws_lambda_event_source_mapping" "mailer" {
  event_source_arn = aws_sqs_queue.mail.arn
  function_name    = aws_lambda_function.mailer.arn
  batch_size       = 1
}

output "mail_queue_url" {
  description = "MAIL_QUEUE_URL in server/.env"
  value       = aws_sqs_queue.mail.url
}
