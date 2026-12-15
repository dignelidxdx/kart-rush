//go:build js && wasm

package main

import (
	"kart-rush/internal/race"
	"syscall/js"
)

func main() {
	states := [2]race.State{race.Start(), race.Start()}
	// Step updates the state based on the input mask.
	// exposes a function to JavaScript that takes an index and a mask,
	// updates the corresponding state, and returns the updated state as a map.
	js.Global().Set("kartStep", js.FuncOf(func(_ js.Value, args []js.Value) any {
		s := &states[args[0].Int()]
		mask := args[1].Int()
		if mask < 0 {
			*s = race.Start()
		} else {
			s.Step(mask)
		}
		speed := s.Speed
		if s.Boost > 0 {
			speed = 36
		}
		return map[string]any{"angle": s.Angle, "radius": s.Radius, "speed": speed, "charge": s.Charge, "boost": s.Boost, "ticks": s.Ticks, "gates": s.Gates, "status": s.Status}
	}))
	select {}
}
