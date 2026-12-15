// Package race is shared by browser playback and native verification.
package race

import "math"

const (
	MaxTicks = 18000
	Throttle = 1 << 0
	Brake    = 1 << 1
	Left     = 1 << 2
	Right    = 1 << 3
	Drift    = 1 << 4
)

type State struct {
	Angle, Radius, Speed        float64
	Charge, Boost, Ticks, Gates int
	Status                      string
}

func Start() State { return State{Radius: 40, Status: "running"} }

// Step updates the state based on the input mask.
func (s *State) Step(mask int) {
	if s.Status != "running" {
		return
	}
	s.Ticks++
	steer := 0
	if mask&Left != 0 {
		steer--
	}
	if mask&Right != 0 {
		steer++
	}
	switch {
	case mask&Brake != 0:
		s.Speed = max(0, s.Speed-0.4)
	case mask&Throttle != 0:
		s.Speed = min(24, s.Speed+0.15)
	default:
		s.Speed = max(0, s.Speed-0.08)
	}
	if s.Boost > 0 {
		s.Boost--
	}
	if mask&Drift != 0 && steer != 0 && s.Speed >= 10 {
		s.Charge++
	} else {
		if mask&Drift == 0 && s.Charge >= 30 && mask&Brake == 0 {
			s.Boost = 45
		}
		s.Charge = 0
	}
	if mask&Brake != 0 {
		s.Boost = 0
	}
	velocity := s.Speed
	if s.Boost > 0 {
		velocity = 36
	}
	lateral := float64(steer) * 0.36
	if s.Charge > 0 {
		lateral *= 1.4
	}
	s.Radius += velocity * lateral / 60
	if s.Radius < 34 || s.Radius > 46 {
		s.Radius = max(34, min(46, s.Radius))
		s.Speed = min(s.Speed, 6)
		s.Boost = 0
		s.Charge = 0
		velocity = s.Speed
	}
	s.Angle += velocity * math.Sqrt(1-lateral*lateral) / (60 * s.Radius)
	if s.Angle >= float64(s.Gates+1)*math.Pi/2 && s.Gates < 3 {
		s.Gates++
	}
	if s.Angle >= 2*math.Pi && s.Gates == 3 {
		s.Status = "finished"
	} else if s.Ticks >= MaxTicks {
		s.Status = "expired"
	}
}
