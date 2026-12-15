package domain

import "slices"

const MaxEntries = 10

type Recording struct {
	Alias  string `json:"alias"`
	Inputs []int  `json:"inputs"`
}

type Result struct {
	ID    string `json:"id"`
	Alias string `json:"alias"`
	Ticks int    `json:"ticks"`
}

type Entry struct {
	Result Result
	Run    Recording
}

// Standings holds the bounded, fastest-first leaderboard for one course.
type Standings struct {
	entries []Entry
}

func NewStandings(entries []Entry) *Standings {
	standings := &Standings{}
	for _, entry := range entries {
		standings.Add(entry)
	}
	return standings
}

func (s *Standings) Add(entry Entry) {
	for _, current := range s.entries {
		if current.Result.ID == entry.Result.ID {
			return
		}
	}
	entry.Run.Inputs = slices.Clone(entry.Run.Inputs)
	s.entries = append(s.entries, entry)
	slices.SortFunc(s.entries, func(a, b Entry) int {
		if a.Result.Ticks == b.Result.Ticks {
			return compareID(a.Result.ID, b.Result.ID)
		}
		return a.Result.Ticks - b.Result.Ticks
	})
	if len(s.entries) > MaxEntries {
		s.entries = s.entries[:MaxEntries]
	}
}

func (s *Standings) Results() []Result {
	results := make([]Result, len(s.entries))
	for i, entry := range s.entries {
		results[i] = entry.Result
	}
	return results
}

func (s *Standings) Replay(id string) (Recording, bool) {
	for _, entry := range s.entries {
		if entry.Result.ID == id {
			run := entry.Run
			run.Inputs = slices.Clone(run.Inputs)
			return run, true
		}
	}
	return Recording{}, false
}

func (s *Standings) Entries() []Entry {
	entries := make([]Entry, len(s.entries))
	for i, entry := range s.entries {
		entry.Run.Inputs = slices.Clone(entry.Run.Inputs)
		entries[i] = entry
	}
	return entries
}

func compareID(a, b string) int {
	if a < b {
		return -1
	}
	if a > b {
		return 1
	}
	return 0
}
