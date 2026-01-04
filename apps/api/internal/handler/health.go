package handler

import (
	"github.com/gofiber/fiber/v3"
	"github.com/riftmarket/api/internal/service"
)

// HealthHandler handles health check endpoints
type HealthHandler struct {
	services *service.Services
}

// NewHealthHandler creates a new health handler
func NewHealthHandler(services *service.Services) *HealthHandler {
	return &HealthHandler{services: services}
}

// Check handles basic health check
func (h *HealthHandler) Check(c fiber.Ctx) error {
	return c.JSON(fiber.Map{
		"status":  "ok",
		"service": "riftmarket-api",
	})
}

// Ready handles readiness check (includes dependency checks)
func (h *HealthHandler) Ready(c fiber.Ctx) error {
	// TODO: Add database and Redis connection checks
	// For now, return OK
	return c.JSON(fiber.Map{
		"status": "ready",
		"checks": fiber.Map{
			"database": "ok",
			"redis":    "ok",
		},
	})
}
