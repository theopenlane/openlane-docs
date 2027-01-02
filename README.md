# Openlane Documentation

This repo holds the markdown files and associated configurations for the [Openlane product documentation](https://docs.theopenlane.io).

## Developing

Setup [Taskfile](https://taskfile.dev/installation/) by following the instructions and using one of the various convenient package managers or installation scripts. After installation,
you can then simply run `task install` to load the associated dependencies. NOTE: the taskfile automation does not install anything related to `npm`, `yarn`, `npx` - we assume these are
in place already.

After installing the needed dependencies, you can run `task dev` to bring up a local docusaurus instance which you'll be able to view in your browser at `http://localhost:8000/`.

### Guidance

When creating new documentation there is very likely a section which already exists that the docs should fit into, try and find it first. If you believe you need to create a new section,
be certain to follow the documented [style guide](docs/docs/developers/contributing/styleguide.mdx) as well as ensuring:

* Markdown files are created with the extension `.mdx`
* Your directory contains a `_category_.json` file with the respective configurations (an empty one of these files can be found in our [templates](templates/_category_.json))
* Include an `overview.mdx` that provides context of what the documentation will cover / the context it's related to
* Ensure your added section fits logically into the left hand nav ordering and/or adjust the ordering appropriately
* Use the provided Taskfile and automation to locally render / view your changes prior to creating a PR

## Deployment

The site is a static Docusaurus build served by the `openlane-docs` Cloudflare Worker, configured in [`docs/wrangler.jsonc`](docs/wrangler.jsonc).
Cloudflare's Git integration builds it with these settings:

| Setting | Value |
| --- | --- |
| Root directory | `docs` |
| Production branch | `main` |
| Build command | `bun run build:cloudflare` |
| Deploy command | `npx wrangler deploy` |
| Preview command | `npx wrangler preview` |
| Build variable | `PIRSCH_KEY` |

The build command fetches the full git history first, because the "Last updated" line on each page comes from it.
Pull requests get a `workers.dev` preview URL. The production hostname is managed in the Cloudflare dashboard, not in `wrangler.jsonc`. Response headers live in [`docs/static/_headers`](docs/static/_headers).

To serve a build locally the way Cloudflare does, run `task build` and then `task preview`.

## Console docs corpus

The in-context docs in the Openlane console are answered from a Vertex AI RAG corpus built from this site.
The [corpus tool](tools/corpus) turns the built site into plain text files,
uploads them to `openlane-docs/<tag>/` in the corpus bucket, and creates a corpus named `openlane-docs-<tag>` from them.

### Release flow

Tagging a release in GitHub runs the `publish docs RAG corpus` step in the [pipeline](.buildkite/pipeline.yaml).
It authenticates to GCP with workload identity federation, builds and verifies a new corpus, and posts the new corpus ID to Slack.
The GCP project, bucket, and workload identity settings come from the `GCP_WIF_AUDIENCE`, `GCP_WIF_SERVICE_ACCOUNT`, `GCP_PROJECT`, and `CORPUS_BUCKET` Buildkite secrets.

Once the message arrives, open the `openlane-ui` Worker in Cloudflare and go to Settings > Builds > Variables and secrets.
Set `GOOGLE_DOCS_RAG_CORPUS_ID` to the new ID, then start a new build of the console. To roll back, set the previous ID and build again.

Old corpora are never deleted automatically. After the console points at the new ID, run `task corpus-prune` to keep the 3 newest release corpora (`openlane-docs-v*`)
and delete the rest. Preview it first with `task corpus-prune -- --dry-run`.

### Running it locally

The upload, ingest, verify, and prune tasks call GCP, so log in with application default credentials first:

```bash
gcloud auth application-default login
```

Then export the project and bucket. Ask the team for the values, they are kept out of this repo:

```bash
export GCP_PROJECT=<project-id>
export CORPUS_BUCKET=<bucket-name>
```

Use a `TAG` starting with `test` for local runs so the release prune never counts them and `task corpus-prune-local` can clean them up.

To build the docs and publish a corpus in one go (everything except prune):

```bash
task corpus-publish TAG=test-local
```

Or run the steps one at a time:

```bash
task build                           # build the docs site
task corpus-extract                  # write corpus_out/ from docs/build
task corpus-upload TAG=test-local    # upload to openlane-docs/test-local/ in the bucket
task corpus-ingest TAG=test-local    # create openlane-docs-test-local and print its ID
task corpus-verify CORPUS=<id>       # check the file count and run a test query
task corpus-prune -- --dry-run       # list the corpora a prune would delete
task corpus-prune-local              # delete every test corpus (openlane-docs-test*)
```

Each corpus task builds the tool first. Run `task corpus-build` on its own to tidy, build, and vet it.

## Contributing

See the stock [contributing guide](.github/CONTRIBUTING.md) and the documentation specific [contributing guide](docs/docs/developers/contributing/styleguide.mdx) for more information.
