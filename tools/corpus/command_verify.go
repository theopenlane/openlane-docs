package main

import (
	"context"
	"fmt"
	"strings"
	"time"

	"cloud.google.com/go/aiplatform/apiv1beta1/aiplatformpb"
	"github.com/cenkalti/backoff/v7"
	"github.com/rs/zerolog/log"
	"github.com/urfave/cli/v3"
)

const previewLength = 200

func verifyCommand() *cli.Command {
	return &cli.Command{
		Name:  "verify",
		Usage: "check a corpus has files and returns results for a test query",
		Flags: []cli.Flag{
			&cli.StringFlag{Name: "corpus", Usage: "corpus ID", Required: true},
			&cli.StringFlag{Name: "query", Usage: "test retrieval query", Value: "how does evidence collection work"},
			&cli.IntFlag{Name: "min-files", Usage: "fail when the corpus has fewer files", Value: 1},
			// vector search indexing can lag a few minutes behind the import
			&cli.UintFlag{Name: "attempts", Usage: "retrieval attempts before failing", Value: 10},
			&cli.DurationFlag{Name: "retry-delay", Usage: "delay between retrieval attempts", Value: 30 * time.Second},
		},
		Action: runVerify,
	}
}

// retrieval is one retrieval query that backoff retries until it returns chunks
type retrieval struct {
	ctx    context.Context
	client *ragClient
	corpus string
	query  string
}

func runVerify(ctx context.Context, c *cli.Command) error {
	client, err := ragClientFromRoot(ctx, c)
	if err != nil {
		return err
	}
	defer client.Close()

	corpus := c.String("corpus")

	files, err := client.countFiles(ctx, corpus)
	if err != nil {
		return err
	}

	log.Info().Str("corpus", corpus).Int("files", files).Msg("corpus files")

	if files < c.Int("min-files") {
		return fmt.Errorf("%w: %d, want at least %d", ErrTooFewFiles, files, c.Int("min-files"))
	}

	q := retrieval{ctx: ctx, client: client, corpus: corpus, query: c.String("query")}

	contexts, err := backoff.Retry(ctx, q.run, backoff.WithBackOff(backoff.NewConstantBackOff(c.Duration("retry-delay"))), backoff.WithMaxTries(c.Uint("attempts")), backoff.WithNotify(logRetry))
	if err != nil {
		return err
	}

	log.Info().Str("query", q.query).Int("chunks", len(contexts)).Msg("retrieval ok")

	for _, rc := range contexts {
		log.Info().Str("source", rc.GetSourceUri()).Str("text", preview(rc.GetText())).Msg("chunk")
	}

	return nil
}

// run returns the retrieved chunks, retrying only when there are none yet
func (q retrieval) run() ([]*aiplatformpb.RagContexts_Context, error) {
	contexts, err := q.client.retrieve(q.ctx, q.corpus, q.query)
	if err != nil {
		return nil, backoff.Permanent(err)
	}

	if len(contexts) == 0 {
		return nil, ErrNoContexts
	}

	return contexts, nil
}

func logRetry(err error, next time.Duration) {
	log.Info().Err(err).Dur("retry_in", next).Msg("no chunks yet, vector search may still be indexing")
}

func preview(text string) string {
	runes := []rune(strings.Join(strings.Fields(text), " "))
	if len(runes) > previewLength {
		return string(runes[:previewLength]) + "..."
	}

	return string(runes)
}
