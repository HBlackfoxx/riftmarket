package middleware

import (
	"strings"

	"github.com/gofiber/fiber/v3"
)

// AuthContext holds authenticated user information
type AuthContext struct {
	Address   string
	SessionID string
}

// Auth creates an authentication middleware
func Auth(jwtSecret string) fiber.Handler {
	return func(c fiber.Ctx) error {
		// Get authorization header
		authHeader := c.Get("Authorization")

		if authHeader == "" {
			// No auth header - continue as unauthenticated
			return c.Next()
		}

		// Parse Bearer token
		parts := strings.Split(authHeader, " ")
		if len(parts) != 2 || strings.ToLower(parts[0]) != "bearer" {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"error":   "invalid_auth_header",
				"message": "Invalid authorization header format",
			})
		}

		token := parts[1]

		// TODO: Validate JWT token and extract claims
		// For now, we'll implement SIWE session-based auth
		_ = token

		return c.Next()
	}
}

// RequireAuth middleware that requires authentication
func RequireAuth() fiber.Handler {
	return func(c fiber.Ctx) error {
		auth := GetAuthContext(c)
		if auth == nil {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"error":   "unauthorized",
				"message": "Authentication required",
			})
		}
		return c.Next()
	}
}

// SetAuthContext sets the auth context on the request
func SetAuthContext(c fiber.Ctx, auth *AuthContext) {
	c.Locals("auth", auth)
}

// GetAuthContext retrieves the auth context from the request
func GetAuthContext(c fiber.Ctx) *AuthContext {
	auth, ok := c.Locals("auth").(*AuthContext)
	if !ok {
		return nil
	}
	return auth
}
