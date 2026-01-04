package middleware

import (
	"fmt"
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/riftmarket/api/internal/config"
)

// Simple in-memory rate limiter store
// In production, use Redis for distributed rate limiting
type rateLimitStore struct {
	requests map[string][]time.Time
}

var store = &rateLimitStore{
	requests: make(map[string][]time.Time),
}

// RateLimiter creates a rate limiting middleware
func RateLimiter(cfg config.RateLimitConfig) fiber.Handler {
	window := time.Duration(cfg.WindowSeconds) * time.Second

	return func(c fiber.Ctx) error {
		// Get client identifier (IP address)
		key := c.IP()

		// Check if authenticated (could increase limit)
		// For now, use the same limit for all
		maxRequests := cfg.MaxRequests

		now := time.Now()
		windowStart := now.Add(-window)

		// Get existing requests for this key
		requests := store.requests[key]

		// Filter out old requests
		var validRequests []time.Time
		for _, t := range requests {
			if t.After(windowStart) {
				validRequests = append(validRequests, t)
			}
		}

		// Check if rate limit exceeded
		if len(validRequests) >= maxRequests {
			c.Set("X-RateLimit-Limit", fmt.Sprintf("%d", maxRequests))
			c.Set("X-RateLimit-Remaining", "0")
			c.Set("X-RateLimit-Reset", fmt.Sprintf("%d", now.Add(window).Unix()))
			c.Set("Retry-After", fmt.Sprintf("%d", cfg.WindowSeconds))

			return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{
				"error":   "rate_limit_exceeded",
				"message": "Too many requests. Please try again later.",
			})
		}

		// Add current request
		validRequests = append(validRequests, now)
		store.requests[key] = validRequests

		// Set rate limit headers
		remaining := maxRequests - len(validRequests)
		c.Set("X-RateLimit-Limit", fmt.Sprintf("%d", maxRequests))
		c.Set("X-RateLimit-Remaining", fmt.Sprintf("%d", remaining))
		c.Set("X-RateLimit-Reset", fmt.Sprintf("%d", now.Add(window).Unix()))

		return c.Next()
	}
}
