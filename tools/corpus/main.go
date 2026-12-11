package main

import (
	"context"
	"os"
	"time"

	"github.com/rs/zerolog"
	"github.com/rs/zerolog/log"
	"github.com/urfave/cli/v3"
)

// runTimeout caps a whole run so a stuck import or delete operation cannot hang the pipeline
const runTimeout = time.Hour

func main() {
	log.Logger = zerolog.New(zerolog.ConsoleWriter{Out: os.Stderr}).With().Timestamp().Logger()

	ctx, cancel := context.WithTimeout(context.Background(), runTimeout)
	err := corpusApp().Run(ctx, os.Args)

	cancel()

	if err != nil {
		log.Fatal().Err(err).Msg("corpus failed")
	}
}

func corpusApp() *cli.Command {
	return &cli.Command{
		Name:  "corpus",
		Usage: "build and publish the docs Vertex AI RAG corpus",
		Flags: []cli.Flag{
			&cli.StringFlag{
				Name:    "project",
				Usage:   "GCP project ID",
				Sources: cli.EnvVars("GCP_PROJECT"),
			},
			&cli.StringFlag{
				Name:    "location",
				Usage:   "Vertex AI region, serverless corpora are us-central1 only",
				Value:   "us-central1",
				Sources: cli.EnvVars("LOCATION"),
			},
		},
		Commands: []*cli.Command{
			extractCommand(),
			uploadCommand(),
			ingestCommand(),
			verifyCommand(),
			pruneCommand(),
		},
	}
}

// ragClientFromRoot builds a RAG client from the root project and location flags
func ragClientFromRoot(ctx context.Context, c *cli.Command) (*ragClient, error) {
	if c.Root().String("project") == "" {
		return nil, ErrProjectRequired
	}

	return newRAGClient(ctx, c.Root().String("project"), c.Root().String("location"))
}
