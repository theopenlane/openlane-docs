package main

import (
	"context"
	"fmt"
	"io"
	"os"
	"path"
	"path/filepath"

	"cloud.google.com/go/storage"
	"github.com/rs/zerolog/log"
	"github.com/urfave/cli/v3"
)

func uploadCommand() *cli.Command {
	return &cli.Command{
		Name:  "upload",
		Usage: "upload extracted corpus files to a GCS prefix",
		Flags: []cli.Flag{
			&cli.StringFlag{Name: "source", Usage: "directory of extracted files", Value: "corpus_out"},
			&cli.StringFlag{Name: "bucket", Usage: "GCS bucket name", Sources: cli.EnvVars("CORPUS_BUCKET"), Required: true},
			&cli.StringFlag{Name: "prefix", Usage: "object prefix, e.g. openlane-docs/v1.2.3", Required: true},
		},
		Action: runUpload,
	}
}

func runUpload(ctx context.Context, c *cli.Command) error {
	client, err := storage.NewClient(ctx)
	if err != nil {
		return err
	}
	defer client.Close()

	source := c.String("source")
	bucket := client.Bucket(c.String("bucket"))

	entries, err := os.ReadDir(source)
	if err != nil {
		return err
	}

	uploaded := 0

	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}

		object := path.Join(c.String("prefix"), entry.Name())
		if err := uploadFile(ctx, bucket.Object(object), filepath.Join(source, entry.Name())); err != nil {
			return fmt.Errorf("upload %s: %w", object, err)
		}

		uploaded++
	}

	log.Info().Int("files", uploaded).Str("dest", fmt.Sprintf("gs://%s/%s/", c.String("bucket"), c.String("prefix"))).Msg("uploaded")

	return nil
}

// uploadFile cancels the write on a copy error, closing the writer would commit a partial object
func uploadFile(ctx context.Context, obj *storage.ObjectHandle, file string) error {
	f, err := os.Open(file)
	if err != nil {
		return err
	}
	defer f.Close()

	ctx, cancel := context.WithCancel(ctx)
	defer cancel()

	w := obj.NewWriter(ctx)
	w.ContentType = "text/plain; charset=utf-8"

	if _, err := io.Copy(w, f); err != nil {
		cancel()
		return err
	}

	return w.Close()
}
