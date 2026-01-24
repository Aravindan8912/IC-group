#!/bin/bash
aws s3 sync dist/icadmin-web s3://icgroupcorp-prod-web --delete --profile=icgroupcorp-prod-iam
aws cloudfront create-invalidation --distribution-id EZ56S0IT741GE --paths "/*"  --profile=icgroupcorp-prod-iam
