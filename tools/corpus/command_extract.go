package main

import (
	"context"
	"fmt"
	"io/fs"
	"net/url"
	"os"
	"path/filepath"
	"slices"
	"strings"

	"github.com/JohannesKaufmann/html-to-markdown/v2/converter"
	"github.com/JohannesKaufmann/html-to-markdown/v2/plugin/base"
	"github.com/JohannesKaufmann/html-to-markdown/v2/plugin/commonmark"
	"github.com/JohannesKaufmann/html-to-markdown/v2/plugin/table"
	"github.com/PuerkitoBio/goquery"
	"github.com/rs/zerolog/log"
	"github.com/urfave/cli/v3"
)

// minContentLength skips pages too short to be useful for retrieval
const minContentLength = 80

// skipSegments are canonical URL path segments of noise pages
var skipSegments = []string{"404", "tags", "search"}

// contentSelectors are tried in order to find the page body
var contentSelectors = []string{".theme-doc-markdown", "article", "main"}

// chromeSelectors are removed from the body before conversion, images are base64 data URIs that bloat chunks
const chromeSelectors = ".pagination-nav, .theme-doc-footer, .breadcrumbs, .table-of-contents, nav, img"

func extractCommand() *cli.Command {
	return &cli.Command{
		Name:  "extract",
		Usage: "convert the built Docusaurus site into plain text markdown files",
		Flags: []cli.Flag{
			&cli.StringFlag{Name: "build", Usage: "built docs site directory", Value: "docs/build"},
			&cli.StringFlag{Name: "out", Usage: "output directory", Value: "corpus_out"},
		},
		Action: runExtract,
	}
}

// extractor converts built HTML pages into corpus files
type extractor struct {
	build   string
	out     string
	conv    *converter.Converter
	written int
	skipped int
}

func runExtract(_ context.Context, c *cli.Command) error {
	e := &extractor{
		build: c.String("build"),
		out:   c.String("out"),
		conv:  converter.NewConverter(converter.WithPlugins(base.NewBasePlugin(), commonmark.NewCommonmarkPlugin(), table.NewTablePlugin())),
	}

	if err := os.MkdirAll(e.out, 0o755); err != nil {
		return err
	}

	if err := removeStaleFiles(e.out); err != nil {
		return err
	}

	if err := filepath.WalkDir(e.build, e.visit); err != nil {
		return err
	}

	log.Info().Int("written", e.written).Int("skipped", e.skipped).Str("out", e.out).Msg("extracted")

	return nil
}

func (e *extractor) visit(path string, d fs.DirEntry, err error) error {
	if err != nil {
		return err
	}

	if d.IsDir() || filepath.Ext(path) != ".html" {
		return nil
	}

	rel, err := filepath.Rel(e.build, path)
	if err != nil {
		return err
	}

	text, ok, err := e.convertPage(path)
	if err != nil {
		return fmt.Errorf("%s: %w", rel, err)
	}

	if !ok {
		e.skipped++
		return nil
	}

	// .txt on purpose: Vertex RAG parses .md as structured and strips headings and tables from chunks
	name := strings.ReplaceAll(strings.TrimSuffix(rel, ".html"), string(filepath.Separator), "__") + ".txt"
	if err := os.WriteFile(filepath.Join(e.out, name), []byte(text), 0o644); err != nil {
		return err
	}

	e.written++

	return nil
}

// convertPage returns the corpus text for a page, or false when the page should be skipped
func (e *extractor) convertPage(path string) (string, bool, error) {
	f, err := os.Open(path)
	if err != nil {
		return "", false, err
	}
	defer f.Close()

	doc, err := goquery.NewDocumentFromReader(f)
	if err != nil {
		return "", false, err
	}

	canonical, _ := doc.Find(`link[rel="canonical"]`).Attr("href")
	if isNoisePage(canonical) {
		return "", false, nil
	}

	content := findContent(doc)
	if content == nil {
		return "", false, nil
	}

	content.Find(chromeSelectors).Remove()

	out, err := e.conv.ConvertNode(content.Nodes[0])
	if err != nil {
		return "", false, err
	}

	md := strings.TrimSpace(string(out))
	if len(md) < minContentLength {
		return "", false, nil
	}

	title := strings.TrimSpace(doc.Find("title").First().Text())

	return fmt.Sprintf("Title: %s\nSource: %s\n\n%s", title, canonical, md), true, nil
}

// findContent returns the first matching page body node
func findContent(doc *goquery.Document) *goquery.Selection {
	for _, sel := range contentSelectors {
		if node := doc.Find(sel).First(); node.Length() > 0 {
			return node
		}
	}

	return nil
}

// removeStaleFiles deletes corpus files from earlier runs so removed pages are not uploaded again
func removeStaleFiles(dir string) error {
	stale, err := filepath.Glob(filepath.Join(dir, "*.txt"))
	if err != nil {
		return err
	}

	for _, file := range stale {
		if err := os.Remove(file); err != nil {
			return err
		}
	}

	return nil
}

// isNoisePage matches whole path segments so a page like /search-filters is still kept
func isNoisePage(canonical string) bool {
	u, err := url.Parse(canonical)
	if err != nil {
		return false
	}

	for segment := range strings.SplitSeq(strings.Trim(u.Path, "/"), "/") {
		if slices.Contains(skipSegments, strings.TrimSuffix(segment, ".html")) {
			return true
		}
	}

	return false
}
