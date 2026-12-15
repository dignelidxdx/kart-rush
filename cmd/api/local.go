//go:build !lambda

package main

import (
	"log"
	"net"
	"net/http"
	"os"
	"time"

	"kart-rush/internal/leaderboard/adapters/memory"
)

func main() {
	addr := os.Getenv("KART_ADDR")
	if addr == "" {
		addr = "127.0.0.1:8080"
	}
	server := http.Server{Addr: addr, Handler: newHandler(memory.NewRepository()), ReadTimeout: 5 * time.Second, WriteTimeout: 5 * time.Second, IdleTimeout: 30 * time.Second}
	listener, err := net.Listen("tcp", server.Addr)
	if err != nil {
		log.Fatal(err)
	}
	log.Println("API listening on", server.Addr)
	log.Fatal(server.Serve(listener))
}
