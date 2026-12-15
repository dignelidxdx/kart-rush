package memory

import (
	"context"
	"sync"

	"kart-rush/internal/leaderboard/domain"
)

type Repository struct {
	mu        sync.RWMutex
	standings *domain.Standings
}

func NewRepository() *Repository {
	return &Repository{standings: domain.NewStandings(nil)}
}

func (r *Repository) List(context.Context) ([]domain.Result, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	return r.standings.Results(), nil
}

func (r *Repository) Replay(_ context.Context, id string) (domain.Recording, bool, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	run, found := r.standings.Replay(id)
	return run, found, nil
}

func (r *Repository) Save(_ context.Context, entry domain.Entry) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.standings.Add(entry)
	return nil
}
