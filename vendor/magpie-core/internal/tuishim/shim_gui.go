//go:build !nogui

// Package tuishim keeps the full TUI in ordinary builds and replaces it with
// an explicit unavailable stub in nogui builds (the slim gateway core). The
// command table still recognises "tui" so callers get a clear error instead of
// a missing-command surprise; gateway/proxy code never calls it.
package tuishim

import "github.com/yetone/magpie/internal/tui"

func Run(ready func()) error { return tui.Run(ready) }

func BackgroundLog() string { return tui.BackgroundLog() }
