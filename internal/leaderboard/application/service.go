package application

import (
	"context"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"regexp"

	"kart-rush/internal/leaderboard/domain"
	"kart-rush/internal/leaderboard/ports"
	"kart-rush/internal/race"
)

const route = "/api/v1/orbit-v1/runs"

var (
	ErrInvalidRecording = errors.New("invalid recording")
	ErrInvalidFinish    = errors.New("recording does not finish the course")
	ErrNotFound         = errors.New("replay not found")
	aliasPattern        = regexp.MustCompile("^[a-zA-Z0-9_]{1,16}$")
)

type Service struct {
	repository ports.Repository
}

func NewService(repository ports.Repository) *Service {
	return &Service{repository: repository}
}

func (s *Service) List(ctx context.Context) ([]domain.Result, error) {
	return s.repository.List(ctx)
}

func (s *Service) Replay(ctx context.Context, id string) (domain.Recording, error) {
	run, found, err := s.repository.Replay(ctx, id)
	if err != nil {
		return domain.Recording{}, err
	}
	if !found {
		return domain.Recording{}, ErrNotFound
	}
	return run, nil
}

func (s *Service) Submit(ctx context.Context, run domain.Recording) (domain.Result, error) {
	if !aliasPattern.MatchString(run.Alias) || len(run.Inputs) < 1 || len(run.Inputs) > race.MaxTicks {
		return domain.Result{}, ErrInvalidRecording
	}

	state := race.Start()
	for _, mask := range run.Inputs {
		if mask < 0 || mask > 31 {
			return domain.Result{}, ErrInvalidRecording
		}
		state.Step(mask)
	}
	if state.Status != "finished" || state.Ticks != len(run.Inputs) {
		return domain.Result{}, ErrInvalidFinish
	}

	payload, err := json.Marshal(run)
	if err != nil {
		return domain.Result{}, err
	}
	id := fmt.Sprintf("%x", sha256.Sum256(append([]byte(route), payload...)))
	result := domain.Result{ID: id, Alias: run.Alias, Ticks: state.Ticks}
	entry := domain.Entry{Result: result, Run: run}
	if err := s.repository.Save(ctx, entry); err != nil {
		return domain.Result{}, err
	}
	return result, nil
}

func IsConflict(err error) bool {
	return errors.Is(err, ports.ErrConflict)
}
