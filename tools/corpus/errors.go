package main

import "errors"

var (
	// ErrProjectRequired is returned when a command that calls Vertex AI has no GCP project
	ErrProjectRequired = errors.New("--project or GCP_PROJECT is required")
	// ErrDisplayNameRequired is returned when ingest creates a corpus without a display name
	ErrDisplayNameRequired = errors.New("--display-name is required when creating a corpus")
	// ErrImportFailed is returned when some files failed to import into the corpus
	ErrImportFailed = errors.New("rag files failed to import")
	// ErrNothingImported is returned when an import finished without importing any files
	ErrNothingImported = errors.New("no rag files were imported")
	// ErrTooFewFiles is returned when a corpus has fewer files than verify expects
	ErrTooFewFiles = errors.New("corpus has too few files")
	// ErrNoContexts is returned when a retrieval query returns no chunks
	ErrNoContexts = errors.New("retrieval returned no chunks")
	// ErrNegativeKeep is returned when prune is asked to keep a negative number of corpora
	ErrNegativeKeep = errors.New("--keep cannot be negative")
	// ErrEmptyPrefix is returned when prune has no prefix, which would match every corpus in the project
	ErrEmptyPrefix = errors.New("--prefix cannot be empty")
)
