# Preview photos uploaded by staff. Private: customers get them through the API, after the ownership check.
resource "aws_s3_bucket" "photos" {
  bucket_prefix = "gradstudio-previews-"
}

resource "aws_s3_bucket_public_access_block" "photos" {
  bucket                  = aws_s3_bucket.photos.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

data "aws_iam_policy_document" "photos" {
  statement {
    actions   = ["s3:PutObject", "s3:GetObject", "s3:DeleteObject"]
    resources = ["${aws_s3_bucket.photos.arn}/previews/*"]
  }
  # Without it S3 answers a missing photo with 403 instead of 404.
  statement {
    actions   = ["s3:ListBucket"]
    resources = [aws_s3_bucket.photos.arn]
  }
}

resource "aws_iam_user_policy" "photos" {
  name   = "preview-photos"
  user   = aws_iam_user.server.name
  policy = data.aws_iam_policy_document.photos.json
}

output "s3_bucket" {
  description = "S3_BUCKET in server/.env"
  value       = aws_s3_bucket.photos.bucket
}
