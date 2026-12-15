# Deploy Kart Rush to AWS

The local Compose images are for development. Amplify Hosting serves the
static browser bundle. API Gateway HTTP API invokes an on-demand Go Lambda
only for leaderboard operations. DynamoDB persists the ten fastest verified
runs per course. S3 holds the private deployment package. No race frame or
steering event needs a network request.

## 1. Prepare release artifacts locally

Use PowerShell 7, Go 1.26+, Node.js 22.18+, npm and AWS CLI v2. Run commands
from the repository root. Use an AWS profile for the intended account, an
existing private artifact bucket in the target region and a billing alert.
Check the target account and the cost of public requests before deployment.

~~~powershell
npm --prefix web ci
npm --prefix web run lint:api
./infra/package.ps1
~~~

This creates a Linux ARM64 bootstrap in `bin/lambda.zip` and a static
`bin/web.zip`. Keep artifacts out of Git.

## 2. Reserve the web origin

In PowerShell, replace the bucket value and select the target region. The
following commands create a manual Amplify app and branch. Reuse an existing
app ID and default domain on subsequent releases.

~~~powershell
$region = 'us-east-1'
$bucket = 'REPLACE-WITH-PRIVATE-ARTIFACT-BUCKET'
$stack = 'kart-rush-demo'
aws sts get-caller-identity
$app = aws amplify create-app --name kart-rush --platform WEB --region $region --query app --output json | ConvertFrom-Json
aws amplify create-branch --app-id $app.appId --branch-name main --region $region
$origin = "https://main.$($app.defaultDomain)"
~~~

## 3. Deploy the API

The [SAM template](../../infra/template.yaml) creates an HTTP API, an
execution role, one function and one retained table. CloudFormation packages
the local ZIP into S3. Stop on a failed command. Review IAM permissions and
the change set in CloudFormation before execution.

~~~powershell
aws cloudformation package --template-file infra/template.yaml --s3-bucket $bucket --s3-prefix kart-rush --output-template-file bin/packaged.yaml --region $region
aws cloudformation validate-template --template-body file://bin/packaged.yaml --region $region
aws cloudformation deploy --template-file bin/packaged.yaml --stack-name $stack --capabilities CAPABILITY_IAM --parameter-overrides "WebOrigin=$origin" --region $region --no-fail-on-empty-changeset
~~~

This command prompts before it executes the CloudFormation change set. Review
the displayed resources and costs before approving. Wait for CREATE_COMPLETE
or UPDATE_COMPLETE. Then read the API origin and check the initial standings.

~~~powershell
$api = aws cloudformation describe-stacks --stack-name $stack --region $region --query "Stacks[0].Outputs[?OutputKey=='ApiOrigin'].OutputValue | [0]" --output text
Invoke-RestMethod "$api/api/v1/orbit-v1/runs"
~~~

## 4. Connect Amplify and publish the browser build

~~~powershell
$env:VITE_API_ORIGIN = $api
npm --prefix web run build
if ($LASTEXITCODE) { throw 'Web build failed' }
./infra/zip-web.ps1
$job = aws amplify create-deployment --app-id $app.appId --branch-name main --region $region --output json | ConvertFrom-Json
Invoke-WebRequest -UseBasicParsing -Method Put -Uri $job.zipUploadUrl -InFile bin/web.zip -ContentType 'application/zip' | Out-Null
aws amplify start-deployment --app-id $app.appId --branch-name main --job-id $job.jobId --region $region
aws amplify get-job --app-id $app.appId --branch-name main --job-id $job.jobId --region $region --query job.summary.status
~~~

The upload URL is temporary. Keep it out of logs. Wait for SUCCEED. The API
origin is public build configuration. Never put AWS keys in the web build.
If the website domain changes, update WebOrigin and redeploy the stack.
If the API origin changes, rebuild the site and Swagger configuration.

## 5. Verify before submission

- Open the Amplify origin in a clean Chrome profile. Check that
  `/generated/game.wasm` returns HTTP 200 and `application/wasm`.
- Finish a lap and submit an alias. Check the OPTIONS and POST responses
  in Chrome. Open `/docs/` and GET the standings in a second profile.
  Retrieve the replay by ID and compare its input count to the returned ticks.
- Check the Scores table in DynamoDB for course `orbit-v1` and a revision.
  Monitor Lambda errors and API Gateway 429 and 5xx responses.
- A 409 means a competing write won. Retry the submission. A 503 indicates
  storage failure. Check the execution role, table name and Lambda logs.
- The demo API accepts anonymous requests. CORS controls browser access only.
  The template throttles gateway traffic to 5 requests/s with a burst of 10.
  Set a budget alarm and review available Lambda concurrency before launch.

## Recovery and cost control

Keep the previous static ZIP and packaged template together. Redeploy that
pair if a release fails. The DynamoDB table is retained when the stack is
removed. Review retained tables, logs, Amplify hosting and S3 objects
separately after judging. Do not remove the public demo during evaluation.

## AWS references

- [Go Lambda ZIP packaging](https://docs.aws.amazon.com/lambda/latest/dg/golang-package.html)
- [SAM HTTP APIs](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-resource-httpapi.html)
- [Manual Amplify deployments](https://docs.aws.amazon.com/amplify/latest/userguide/manual-deploys.html)
