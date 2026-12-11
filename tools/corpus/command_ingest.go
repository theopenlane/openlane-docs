package main

import (
	"context"
	"errors"
	"fmt"

	"github.com/rs/zerolog/log"
	"github.com/urfave/cli/v3"
)

func ingestCommand() *cli.Command {
	return &cli.Command{
		Name:  "ingest",
		Usage: "create a corpus, import files from GCS and print the corpus ID to stdout",
		Flags: []cli.Flag{
			&cli.StringFlag{Name: "gcs-uri", Usage: "GCS prefix to import, e.g. gs://BUCKET/openlane-docs/v1.2.3/", Required: true},
			&cli.StringFlag{Name: "display-name", Usage: "display name for a new corpus, e.g. openlane-docs-v1.2.3"},
			&cli.StringFlag{Name: "corpus", Usage: "import into this existing corpus ID instead of creating one"},
			&cli.Int32Flag{Name: "chunk-size", Usage: "chunk size in tokens", Value: 1024},
			&cli.Int32Flag{Name: "chunk-overlap", Usage: "chunk overlap in tokens", Value: 200},
			&cli.Int32Flag{Name: "max-embedding-rpm", Usage: "max embedding requests per minute", Value: 1000},
		},
		Action: runIngest,
	}
}

func runIngest(ctx context.Context, c *cli.Command) error {
	client, err := ragClientFromRoot(ctx, c)
	if err != nil {
		return err
	}
	defer client.Close()

	corpus := c.String("corpus")
	created := corpus == ""

	if created {
		if c.String("display-name") == "" {
			return ErrDisplayNameRequired
		}

		newCorpus, err := client.createCorpus(ctx, c.String("display-name"))
		if err != nil {
			return err
		}

		corpus = newCorpus.GetName()
		log.Info().Str("corpus", corpus).Msg("created corpus")
	}

	if err := importCorpus(ctx, client, corpus, c); err != nil {
		if created {
			return errors.Join(err, removeFailedCorpus(ctx, client, corpus))
		}

		return err
	}

	fmt.Println(corpusID(client.corpusName(corpus)))

	return nil
}

// importCorpus imports the GCS files and fails when any file failed or nothing was imported
func importCorpus(ctx context.Context, client *ragClient, corpus string, c *cli.Command) error {
	resp, err := client.importFiles(ctx, corpus, c.String("gcs-uri"), c.Int32("chunk-size"), c.Int32("chunk-overlap"), c.Int32("max-embedding-rpm"))
	if err != nil {
		return err
	}

	log.Info().Int64("imported", resp.GetImportedRagFilesCount()).Int64("skipped", resp.GetSkippedRagFilesCount()).Int64("failed", resp.GetFailedRagFilesCount()).Msg("import done")

	if resp.GetFailedRagFilesCount() > 0 {
		return fmt.Errorf("%w: %d failed", ErrImportFailed, resp.GetFailedRagFilesCount())
	}

	if resp.GetImportedRagFilesCount()+resp.GetSkippedRagFilesCount() == 0 {
		return ErrNothingImported
	}

	return nil
}

// removeFailedCorpus deletes a corpus this run created so a failed release never counts toward prune
func removeFailedCorpus(ctx context.Context, client *ragClient, corpus string) error {
	log.Warn().Str("corpus", corpus).Msg("import failed, deleting the new corpus")

	if err := client.deleteCorpus(ctx, corpus); err != nil {
		return fmt.Errorf("delete failed corpus %s: %w", corpus, err)
	}

	return nil
}
