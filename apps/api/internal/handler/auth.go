package handler

import (
	"github.com/gofiber/fiber/v3"
	"github.com/riftmarket/api/internal/service"
)

// AuthHandler handles authentication endpoints
type AuthHandler struct {
	authService *service.AuthService
}

// NewAuthHandler creates a new auth handler
func NewAuthHandler(authService *service.AuthService) *AuthHandler {
	return &AuthHandler{authService: authService}
}

// GetNonceRequest is the request for getting a nonce
type GetNonceRequest struct {
	Address string `json:"address" validate:"required"`
}

// GetNonce generates a nonce for SIWE authentication
func (h *AuthHandler) GetNonce(c fiber.Ctx) error {
	address := c.Query("address")
	if address == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "missing_address",
			"message": "Address query parameter is required",
		})
	}

	nonce, err := h.authService.GenerateNonce(c.Context(), address)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "nonce_generation_failed",
			"message": "Failed to generate nonce",
		})
	}

	return c.JSON(fiber.Map{
		"nonce": nonce,
	})
}

// VerifyRequest is the request for verifying SIWE
type VerifyRequest struct {
	Message   string `json:"message" validate:"required"`
	Signature string `json:"signature" validate:"required"`
}

// Verify verifies a SIWE message and creates a session
func (h *AuthHandler) Verify(c fiber.Ctx) error {
	var req VerifyRequest
	if err := c.Bind().JSON(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_request",
			"message": "Invalid request body",
		})
	}

	if req.Message == "" || req.Signature == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "missing_fields",
			"message": "Message and signature are required",
		})
	}

	session, err := h.authService.VerifySIWE(c.Context(), req.Message, req.Signature)
	if err != nil {
		status := fiber.StatusUnauthorized
		errorCode := "verification_failed"

		switch err {
		case service.ErrInvalidNonce:
			errorCode = "invalid_nonce"
		case service.ErrInvalidSIWE:
			errorCode = "invalid_siwe"
		}

		return c.Status(status).JSON(fiber.Map{
			"error":   errorCode,
			"message": err.Error(),
		})
	}

	return c.JSON(fiber.Map{
		"sessionId": session.ID,
		"address":   session.Address,
		"expiresAt": session.ExpiresAt,
	})
}

// Logout destroys the current session
func (h *AuthHandler) Logout(c fiber.Ctx) error {
	sessionID := c.Get("X-Session-ID")
	if sessionID == "" {
		// Try to get from cookie
		sessionID = c.Cookies("session_id")
	}

	if sessionID == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "no_session",
			"message": "No session found",
		})
	}

	if err := h.authService.DeleteSession(c.Context(), sessionID); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "logout_failed",
			"message": "Failed to logout",
		})
	}

	return c.JSON(fiber.Map{
		"status": "logged_out",
	})
}
