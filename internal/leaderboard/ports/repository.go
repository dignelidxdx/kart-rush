package ports

import (
	"context"
	"errors"

	"kart-rush/internal/leaderboard/domain"
)

var ErrConflict = errors.New("leaderboard revision conflict")

type Repository interface {
	List(context.Context) ([]domain.Result, error)
	Replay(context.Context, string) (domain.Recording, bool, error)
	Save(context.Context, domain.Entry) error
}
