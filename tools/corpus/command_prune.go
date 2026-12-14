package main

import (
	"context"
	"slices"
	"strings"

	"cloud.google.com/go/aiplatform/apiv1beta1/aiplatformpb"
	"github.com/rs/zerolog/log"
	"github.com/urfave/cli/v3"
)

func pruneCommand() *cli.Command {
	return &cli.Command{
		Name:  "prune",
		Usage: "delete corpora matching --prefix except the newest --keep",
		Flags: []cli.Flag{
			&cli.StringFlag{Name: "prefix", Usage: "display name prefix of the corpora to prune", Value: "openlane-docs-v"},
			&cli.IntFlag{Name: "keep", Usage: "number of newest corpora to keep", Value: 3},
			&cli.BoolFlag{Name: "dry-run", Usage: "print what would be deleted"},
		},
		Action: runPrune,
	}
}

func runPrune(ctx context.Context, c *cli.Command) error {
	if c.Int("keep") < 0 {
		return ErrNegativeKeep
	}

	if c.String("prefix") == "" {
		return ErrEmptyPrefix
	}

	client, err := ragClientFromRoot(ctx, c)
	if err != nil {
		return err
	}
	defer client.Close()

	corpora, err := client.listCorpora(ctx)
	if err != nil {
		return err
	}

	for _, corpus := range staleCorpora(corpora, c.String("prefix"), c.Int("keep")) {
		if c.Bool("dry-run") {
			log.Info().Str("name", corpus.GetDisplayName()).Str("id", corpusID(corpus.GetName())).Msg("would delete")
			continue
		}

		if err := client.deleteCorpus(ctx, corpus.GetName()); err != nil {
			return err
		}

		log.Info().Str("name", corpus.GetDisplayName()).Str("id", corpusID(corpus.GetName())).Msg("deleted")
	}

	return nil
}

// staleCorpora returns the prefix-matched corpora older than the newest keep
func staleCorpora(corpora []*aiplatformpb.RagCorpus, prefix string, keep int) []*aiplatformpb.RagCorpus {
	var matched []*aiplatformpb.RagCorpus

	for _, corpus := range corpora {
		if strings.HasPrefix(corpus.GetDisplayName(), prefix) {
			matched = append(matched, corpus)
		}
	}

	if len(matched) <= keep {
		return nil
	}

	slices.SortFunc(matched, newestFirst)

	return matched[keep:]
}

func newestFirst(a, b *aiplatformpb.RagCorpus) int {
	return b.GetCreateTime().AsTime().Compare(a.GetCreateTime().AsTime())
}
