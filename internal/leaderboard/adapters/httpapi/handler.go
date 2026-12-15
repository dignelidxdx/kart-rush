package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log"
	"mime"
	"net/http"

	"kart-rush/internal/leaderboard/application"
	"kart-rush/internal/leaderboard/domain"
)

const runsRoute = "/api/v1/orbit-v1/runs"

type service interface {
	List(ctx context.Context) ([]domain.Result, error)
	Replay(ctx context.Context, id string) (domain.Recording, error)
	Submit(ctx context.Context, run domain.Recording) (domain.Result, error)
}

type Handler struct {
	service service
}

func NewHandler(service service) http.Handler {
	handler := &Handler{service: service}
	mux := http.NewServeMux()
	mux.HandleFunc("GET "+runsRoute, handler.list)
	mux.HandleFunc("POST "+runsRoute, handler.submit)
	mux.HandleFunc("GET "+runsRoute+"/{id}", handler.replay)
	return mux
}

func (h *Handler) list(w http.ResponseWriter, r *http.Request) {
	results, err := h.service.List(r.Context())
	if err != nil {
		h.storageError(w, err)
		return
	}
	respond(w, results)
}

func (h *Handler) replay(w http.ResponseWriter, r *http.Request) {
	run, err := h.service.Replay(r.Context(), r.PathValue("id"))
	if errors.Is(err, application.ErrNotFound) {
		http.NotFound(w, r)
		return
	}
	if err != nil {
		h.storageError(w, err)
		return
	}
	respond(w, run)
}

func (h *Handler) submit(w http.ResponseWriter, r *http.Request) {
	typ, _, _ := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if typ != "application/json" {
		http.Error(w, "Expected JSON", http.StatusUnsupportedMediaType)
		return
	}
	data, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 65536))
	if err != nil {
		http.Error(w, "Invalid request size", http.StatusRequestEntityTooLarge)
		return
	}
	run, ok := decodeRecording(data)
	if !ok {
		http.Error(w, "Invalid recording", http.StatusBadRequest)
		return
	}
	result, err := h.service.Submit(r.Context(), run)
	switch {
	case errors.Is(err, application.ErrInvalidRecording):
		http.Error(w, "Invalid recording", http.StatusBadRequest)
	case errors.Is(err, application.ErrInvalidFinish):
		http.Error(w, "Invalid finish", http.StatusUnprocessableEntity)
	case application.IsConflict(err):
		http.Error(w, "Standings changed. Retry the submission.", http.StatusConflict)
	case err != nil:
		h.storageError(w, err)
	default:
		respond(w, result)
	}
}

func decodeRecording(data []byte) (domain.Recording, bool) {
	var fields map[string]json.RawMessage
	var run domain.Recording
	var inputs []*int
	if json.Unmarshal(data, &fields) != nil || len(fields) != 2 ||
		json.Unmarshal(fields["alias"], &run.Alias) != nil ||
		json.Unmarshal(fields["inputs"], &inputs) != nil {
		return domain.Recording{}, false
	}
	for _, mask := range inputs {
		if mask == nil {
			return domain.Recording{}, false
		}
		run.Inputs = append(run.Inputs, *mask)
	}
	return run, true
}

func (h *Handler) storageError(w http.ResponseWriter, err error) {
	log.Printf("Leaderboard storage failed: %T", err)
	http.Error(w, "Leaderboard unavailable", http.StatusServiceUnavailable)
}

func respond(w http.ResponseWriter, value any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	_ = json.NewEncoder(w).Encode(value)
}
