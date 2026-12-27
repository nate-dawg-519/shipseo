# OpenSSF Scorecard: what the badge means

The [Scorecard badge](https://scorecard.dev/viewer/?uri=github.com/nate-dawg-519/shipseo) is an independent, automated look at how safely this project is run. It is recalculated every week, so follow the link for today's score. This page explains the checks that are not at full marks and what is being done about them. A check that needs a second person stays low until there is one.

| Check | Where it stands |
|---|---|
| Signed-Releases | Releases from 1.1.0 carry a Sigstore bundle and signed SLSA provenance. Earlier releases have no files attached |
| Branch-Protection | `main` has a ruleset: every change needs a pull request and passing tests on Node 22, 24 and 26, with no force pushes, no deletion and no bypass for anyone. It does not require an approving review yet, because there is only one maintainer |
| SAST | CodeQL runs on every push, every pull request and weekly. Scorecard looks at the last 30 merged changes, so ones from before CodeQL was added on 19 December 2026 count against it for a while |
| Code-Review | Needs a second person. See below |
| Contributors | Needs people from other organisations to land changes. See below |
| Maintained | Scorecard gives 0 to any repository under 90 days old. This one counts from 23 January 2027 |

ShipSEO also has the passing [OpenSSF Best Practices badge](https://www.bestpractices.dev/projects/18411), where every answer is public.

To verify a release yourself:

```bash
gh release download v1.2.0 -R nate-dawg-519/shipseo -p '*.tgz'
gh attestation verify shipseo-1.2.0.tgz -R nate-dawg-519/shipseo
```

## Code review and contributors

Code-Review counts how many recent changes were approved by someone other than their author. Contributors counts people from different organisations who have landed changes. The honest way to raise either is for more people to take part, and you can help:

- **Review a pull request.** Leave an approving review on one that looks right to you, or say what does not.
- **Pick up a [good first issue](https://github.com/nate-dawg-519/shipseo/labels/good%20first%20issue).** They are small and well described, and several need no code.
