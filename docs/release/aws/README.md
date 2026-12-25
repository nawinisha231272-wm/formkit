# AWS policy proposals (review only)

These files are un-applied examples. They create no permissions and are not referenced by an
active workflow. No role, OIDC provider, bucket, environment variable, secret or AWS setting was
changed. The current release path is manual owner-session deployment from an exact green SHA.

## OIDC subject facts

The repository was created after GitHub's immutable default subject rollout on 2026-07-15. The
GitHub API reports repository owner ID `263082628` and repository ID `1425861031`. GitHub's OIDC
reference documents the branch subject as:

```text
repo:nawinisha231272-wm@263082628/formkit@1425861031:ref:refs/heads/next
```

and the protected environment subject as:

```text
repo:nawinisha231272-wm@263082628/formkit@1425861031:environment:dev-preview
```

The policy drafts use those immutable subjects and `aud=sts.amazonaws.com`. This is a
documentation check only, not proof of the actual token or a role assumption. Before any future
grant, inspect the OIDC token claims from the trusted, protected workflow and confirm the live
subject format and the AWS IAM condition keys. No workflow currently requests `id-token: write`.

Primary reference: [GitHub OpenID Connect reference](https://docs.github.com/en/actions/reference/security/oidc).
GitHub documents `repository_id`, `repository_owner_id`, `ref`, `workflow_ref`, `workflow_sha` and
`run_attempt` claims there, and explains the post-July 15 immutable default subject format.

## Future artifact writer

`artifact-writer-trust.json` and `artifact-writer-policy.json` are future proposals only. The
subject is restricted to the exact `next` branch. A future encrypted publisher design must ensure
the workflow receives only ciphertext and verifies the package before a conditional write. It
must not restore plaintext from GitHub cache or upload a release payload with Actions artifacts.
Branch protection and workflow-file review remain part of the security boundary.

## Future deployer

`deployer-trust.json` requires the exact `dev-preview` environment subject. If considered later,
the environment must allow only the reviewed `main` workflow and require owner approval. S3 reads
must remain under the exact private artifact prefix and Amplify actions under one app/branch and
job ARN. The existing app ARN must be reviewed in the owner session; this repository intentionally
contains only account placeholders.

The policy draft uses `StartDeployment` with a documented S3 bucket/prefix source. Whether
Amplify can read the private prefix under the eventual account policy remains unverified. Do not
add `CreateDeployment` with `Resource: "*"` without separate owner approval if the private-prefix
path is not viable.

## Bucket and retention

If an owner approves an automated store, require S3 Block Public Access, TLS, encryption,
versioning and write-once conditional puts. Exact-count retention needs a separate reviewed
cleanup role; age-based lifecycle alone does not mean “keep 14 releases.” The retention policy
proposal is not part of any active workflow or role.

## AWS source references

- [Amplify StartDeployment API](https://docs.aws.amazon.com/amplify/latest/APIReference/API_StartDeployment.html)
- [Amplify service authorization](https://docs.aws.amazon.com/service-authorization/latest/reference/list_amplify.html)
- [S3 conditional writes](https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html)
- [GitHub OpenID Connect reference](https://docs.github.com/en/actions/reference/security/oidc)
