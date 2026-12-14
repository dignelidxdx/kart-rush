package main

import (
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"io"
	"mime"
	"net/http"
	"regexp"
	"slices"
	"strings"
	"sync"

	"kart-rush/internal/race"
)

const route = "/api/v1/orbit-v1/runs"

var alias = regexp.MustCompile("^[a-zA-Z0-9_]{1,16}$")

type recording struct {
	Alias  string `json:"alias"`
	Inputs []int  `json:"inputs"`
}
type result struct {
	ID    string `json:"id"`
	Alias string `json:"alias"`
	Ticks int    `json:"ticks"`
}
type entry struct {
	result
	run recording
}
type leaderboard struct {
	sync.Mutex
	rows []entry
}

func respond(w http.ResponseWriter, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	json.NewEncoder(w).Encode(v)
}
func (b *leaderboard) list(w http.ResponseWriter, r *http.Request) {
	b.Lock()
	out := make([]result, len(b.rows))
	for i, row := range b.rows {
		out[i] = row.result
	}
	b.Unlock()
	respond(w, out)
}
func (b *leaderboard) replay(w http.ResponseWriter, r *http.Request) {
	b.Lock()
	for _, row := range b.rows {
		if row.ID == r.PathValue("id") {
			b.Unlock()
			respond(w, row.run)
			return
		}
	}
	b.Unlock()
	http.NotFound(w, r)
}
func (b *leaderboard) save(e entry) {
	b.Lock()
	defer b.Unlock()
	for _, row := range b.rows {
		if row.ID == e.ID {
			return
		}
	}
	b.rows = append(b.rows, e)
	slices.SortFunc(b.rows, func(a, c entry) int {
		if a.Ticks == c.Ticks {
			return strings.Compare(a.ID, c.ID)
		}
		return a.Ticks - c.Ticks
	})
	if len(b.rows) > 10 {
		b.rows = slices.Delete(b.rows, 10, len(b.rows))
	}
}
func (b *leaderboard) submit(w http.ResponseWriter, r *http.Request) {
	typ, _, _ := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if typ != "application/json" {
		http.Error(w, "Expected JSON", 415)
		return
	}
	data, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 65536))
	if err != nil {
		http.Error(w, "Invalid request size", 413)
		return
	}
	var fields map[string]json.RawMessage
	var run recording
	var inputs []*int
	if json.Unmarshal(data, &fields) != nil || len(fields) != 2 || json.Unmarshal(fields["alias"], &run.Alias) != nil || !alias.MatchString(run.Alias) || json.Unmarshal(fields["inputs"], &inputs) != nil || len(inputs) < 1 || len(inputs) > race.MaxTicks {
		http.Error(w, "Invalid recording", 400)
		return
	}
	state := race.Start()
	for _, m := range inputs {
		if m == nil || *m < 0 || *m > 31 {
			http.Error(w, "Invalid input", 400)
			return
		}
		state.Step(*m)
		run.Inputs = append(run.Inputs, *m)
	}
	if state.Status != "finished" || state.Ticks != len(inputs) {
		http.Error(w, "Invalid finish", 422)
		return
	}
	payload, _ := json.Marshal(run)
	id := fmt.Sprintf("%x", sha256.Sum256(append([]byte(route), payload...)))
	score := result{id, run.Alias, state.Ticks}
	b.save(entry{score, run})
	respond(w, score)
}
func routes(b *leaderboard) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET "+route, b.list)
	mux.HandleFunc("POST "+route, b.submit)
	mux.HandleFunc("GET "+route+"/{id}", b.replay)
	return mux
}
