# Contributing to the Headlamp Website

Thank you for your interest in contributing! This repository holds the source of
[headlamp.dev](https://headlamp.dev), and contributions follow the
[Headlamp](https://github.com/kubernetes-sigs/headlamp) contribution process:

- [Contributing guidelines](https://headlamp.dev/docs/latest/contributing/)
- [Code of Conduct](https://github.com/kubernetes-sigs/headlamp/blob/main/code-of-conduct.md)
- [#headlamp](https://kubernetes.slack.com/messages/headlamp) channel in the Kubernetes Slack
- [Monthly community meeting](https://zoom-lfx.platform.linuxfoundation.org/meetings/headlamp)

## What lives where

- **Documentation pages** are written in the `docs` directory of the
  [headlamp](https://github.com/kubernetes-sigs/headlamp) repository. Open pull
  requests for the documentation there; this website links to those files when it
  is built.
- **Everything else on the website** lives here: the site code, the blog posts in
  `blog/`, and the plugins page.

## Running the website locally

The website is built with [Docusaurus](https://docusaurus.io/):

```bash
npm install
npm start
```

See the [README](./README.md) for how to link a local copy of the documentation,
add plugins to the plugins page, and lint documentation with Vale.

## Pull requests

- Keep each pull request to one change where you can.
- Start commit messages with the area you changed, for example
  `blog: Add Kueue admission troubleshooting guide` or
  `static: Add Netlify security headers for headlamp.dev`.
- Sign off every commit (`git commit -s`). The DCO check requires a
  `Signed-off-by` line that matches the commit author.

## Security issues

Do not report security issues in public issues or pull requests. Follow the
[security issues](https://headlamp.dev/docs/latest/contributing/#security-issues)
section of the Headlamp contributing guidelines.
