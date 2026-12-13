package main

import (
	"context"
	"errors"
	"fmt"
	"strings"

	aiplatform "cloud.google.com/go/aiplatform/apiv1beta1"
	"cloud.google.com/go/aiplatform/apiv1beta1/aiplatformpb"
	"github.com/googleapis/gax-go/v2"
	"google.golang.org/api/option"
)

// dataAPIVersion is the API version the RAG data client calls
const dataAPIVersion = "v1beta1"

// ragClient wraps the Vertex AI RAG Engine clients for one project and location
type ragClient struct {
	data      *aiplatform.VertexRagDataClient
	retrieval *aiplatform.VertexRagClient
	parent    string
}

// newRAGClient builds REST clients on the regional endpoint, the RAG data service is not served over gRPC there
func newRAGClient(ctx context.Context, project, location string) (*ragClient, error) {
	endpoint := option.WithEndpoint(fmt.Sprintf("https://%s-aiplatform.googleapis.com", location))

	data, err := aiplatform.NewVertexRagDataRESTClient(ctx, endpoint)
	if err != nil {
		return nil, err
	}

	retrieval, err := aiplatform.NewVertexRagRESTClient(ctx, endpoint)
	if err != nil {
		return nil, errors.Join(err, data.Close())
	}

	return &ragClient{data: data, retrieval: retrieval, parent: fmt.Sprintf("projects/%s/locations/%s", project, location)}, nil
}

func (r *ragClient) Close() error {
	return errors.Join(r.data.Close(), r.retrieval.Close())
}

// corpusName accepts a bare corpus ID or a full resource name
func (r *ragClient) corpusName(corpus string) string {
	if strings.HasPrefix(corpus, "projects/") {
		return corpus
	}

	return r.parent + "/ragCorpora/" + corpus
}

// createCorpus creates a serverless corpus, which picks its own embedding model and uses Vector Search 2.0
func (r *ragClient) createCorpus(ctx context.Context, displayName string) (*aiplatformpb.RagCorpus, error) {
	op, err := r.data.CreateRagCorpus(ctx, &aiplatformpb.CreateRagCorpusRequest{
		Parent: r.parent,
		RagCorpus: &aiplatformpb.RagCorpus{
			DisplayName: displayName,
			BackendConfig: &aiplatformpb.RagCorpus_VectorDbConfig{
				VectorDbConfig: &aiplatformpb.RagVectorDbConfig{
					VectorDb: &aiplatformpb.RagVectorDbConfig_RagManagedVertexVectorSearch_{
						RagManagedVertexVectorSearch: &aiplatformpb.RagVectorDbConfig_RagManagedVertexVectorSearch{},
					},
				},
			},
		},
	})
	if err != nil {
		return nil, err
	}

	return op.Wait(ctx, pollPath(op.Name()))
}

// importFiles imports every file under a GCS URI into the corpus
func (r *ragClient) importFiles(ctx context.Context, corpus, gcsURI string, chunkSize, chunkOverlap, maxEmbeddingRPM int32) (*aiplatformpb.ImportRagFilesResponse, error) {
	op, err := r.data.ImportRagFiles(ctx, &aiplatformpb.ImportRagFilesRequest{
		Parent: r.corpusName(corpus),
		ImportRagFilesConfig: &aiplatformpb.ImportRagFilesConfig{
			ImportSource: &aiplatformpb.ImportRagFilesConfig_GcsSource{
				GcsSource: &aiplatformpb.GcsSource{Uris: []string{gcsURI}},
			},
			RagFileTransformationConfig: &aiplatformpb.RagFileTransformationConfig{
				RagFileChunkingConfig: &aiplatformpb.RagFileChunkingConfig{
					ChunkingConfig: &aiplatformpb.RagFileChunkingConfig_FixedLengthChunking_{
						FixedLengthChunking: &aiplatformpb.RagFileChunkingConfig_FixedLengthChunking{ChunkSize: chunkSize, ChunkOverlap: chunkOverlap},
					},
				},
			},
			MaxEmbeddingRequestsPerMin: maxEmbeddingRPM,
		},
	})
	if err != nil {
		return nil, err
	}

	return op.Wait(ctx, pollPath(op.Name()))
}

func (r *ragClient) countFiles(ctx context.Context, corpus string) (int, error) {
	count := 0

	for _, err := range r.data.ListRagFiles(ctx, &aiplatformpb.ListRagFilesRequest{Parent: r.corpusName(corpus)}).All() {
		if err != nil {
			return 0, err
		}

		count++
	}

	return count, nil
}

func (r *ragClient) listCorpora(ctx context.Context) ([]*aiplatformpb.RagCorpus, error) {
	var corpora []*aiplatformpb.RagCorpus

	for corpus, err := range r.data.ListRagCorpora(ctx, &aiplatformpb.ListRagCorporaRequest{Parent: r.parent}).All() {
		if err != nil {
			return nil, err
		}

		corpora = append(corpora, corpus)
	}

	return corpora, nil
}

// deleteCorpus deletes a corpus and all of its files
func (r *ragClient) deleteCorpus(ctx context.Context, corpus string) error {
	op, err := r.data.DeleteRagCorpus(ctx, &aiplatformpb.DeleteRagCorpusRequest{Name: r.corpusName(corpus), Force: true})
	if err != nil {
		return err
	}

	return op.Wait(ctx, pollPath(op.Name()))
}

// retrieve runs a retrieval query against one corpus
func (r *ragClient) retrieve(ctx context.Context, corpus, query string) ([]*aiplatformpb.RagContexts_Context, error) {
	resp, err := r.retrieval.RetrieveContexts(ctx, &aiplatformpb.RetrieveContextsRequest{
		Parent: r.parent,
		Query:  &aiplatformpb.RagQuery{Query: &aiplatformpb.RagQuery_Text{Text: query}},
		DataSource: &aiplatformpb.RetrieveContextsRequest_VertexRagStore_{
			VertexRagStore: &aiplatformpb.RetrieveContextsRequest_VertexRagStore{
				RagResources: []*aiplatformpb.RetrieveContextsRequest_VertexRagStore_RagResource{{RagCorpus: r.corpusName(corpus)}},
			},
		},
	})
	if err != nil {
		return nil, err
	}

	return resp.GetContexts().GetContexts(), nil
}

// corpusID returns the trailing ID of a corpus resource name
func corpusID(name string) string {
	return name[strings.LastIndex(name, "/")+1:]
}

// pollPath overrides the REST client's /ui/ operation path, which the regional endpoint answers with a 404
func pollPath(operation string) gax.CallOption {
	return gax.WithPath("/" + dataAPIVersion + "/" + operation)
}
