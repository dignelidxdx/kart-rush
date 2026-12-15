package main

import (
	"net/http"

	"kart-rush/internal/leaderboard/adapters/httpapi"
	"kart-rush/internal/leaderboard/application"
	"kart-rush/internal/leaderboard/ports"
)

// newHandler is the composition root shared by local and Lambda runtimes.
func newHandler(repository ports.Repository) http.Handler {
	return httpapi.NewHandler(application.NewService(repository))
}
