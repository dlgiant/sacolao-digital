# Cost Explorer API Cost Reduction Plan

## Current Situation

- **Daily Cost**: $5.76/day (~$173/month)
- **API Calls**: 576-589 requests per day
- **Pattern**: Calls every 10 minutes (144x/day for each API type)
- **APIs Used**: GetCostAndUsage, GetCostForecast

## Immediate Actions to Stop Costs

### 1. Check for Running Processes

```bash
# Check for any cron jobs
crontab -l

# Check for running processes with cost/aws keywords
ps aux | grep -E "cost|aws|ce-|GetCost"

# Check systemd timers
systemctl list-timers --all | grep -i cost
```

### 2. Check AWS Systems Manager

```bash
# Check for SSM associations
aws ssm list-associations --region us-east-1

# Check for maintenance windows
aws ssm describe-maintenance-windows --region us-east-1
```

### 3. Check for EC2 instances with cost monitoring scripts

```bash
# Check user data scripts on EC2 instances
aws ec2 describe-instances --region us-east-1 --query 'Reservations[*].Instances[*].[InstanceId,Tags[?Key==`Name`].Value|[0],State.Name]' --output table

# For each running instance, check user data
aws ec2 describe-instance-attribute --instance-id <instance-id> --attribute userData --region us-east-1
```

### 4. Check GitHub Actions

```bash
# Review GitHub Actions workflows in infrastructure repos
gh workflow list -R dlgiant/cabruca-infrastructure
gh workflow list -R dlgiant/cabruca-data-pipeline

# Disable any workflows making CE API calls
gh workflow disable <workflow-name> -R <repo>
```

### 5. Check for third-party cost management tools

- Review any installed cost management tools (CloudHealth, CloudCheckr, etc.)
- Check for browser extensions or desktop apps polling AWS

## Long-term Solutions

### Option 1: Reduce API Call Frequency

- Change from every 10 minutes to hourly or daily
- Estimated savings: $5.50/day (95% reduction)

### Option 2: Use AWS Budgets Instead

- Set up AWS Budgets with alerts ($0.02/day per budget)
- Much cheaper than frequent CE API calls

### Option 3: Cache Results

- Implement caching layer for cost data
- Query CE API once per day, serve from cache

### Option 4: Use Cost and Usage Reports

- Enable CUR (Cost and Usage Reports)
- Query S3/Athena instead of CE API
- Near real-time data at fraction of cost

## Recommended Immediate Action

1. Find and stop the process making calls every 10 minutes
2. Implement daily cost checks instead (24x reduction in API calls)
3. Set up AWS Budgets for alerts
4. Enable Cost and Usage Reports for detailed analysis

## Commands to Execute

### Find the culprit

```bash
# Check IAM user access keys last used
aws iam list-access-keys --user-name terraform-user
aws iam get-access-key-last-used --access-key-id <key-id>

# Check CloudWatch Logs for any cost-related log groups
aws logs describe-log-groups --region us-east-1 | grep -i cost

# Look for any automation tools
which aws-cost-report
which cloud-custodian
```

### Temporary cost reduction

```bash
# Create IAM policy to deny CE access temporarily
aws iam put-user-policy --user-name terraform-user --policy-name DenyCostExplorer --policy-document '{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Deny",
    "Action": ["ce:*"],
    "Resource": "*"
  }]
}'
```

## Expected Savings

- Current: $173/month
- After optimization: <$10/month
- Savings: ~$163/month ($1,956/year)
