package handler

import (
	"strconv"

	"github.com/gofiber/fiber/v3"
	"github.com/riftmarket/api/internal/service"
)

// TokenHandler handles token endpoints
type TokenHandler struct {
	tokenService *service.TokenService
}

// NewTokenHandler creates a new token handler
func NewTokenHandler(tokenService *service.TokenService) *TokenHandler {
	return &TokenHandler{tokenService: tokenService}
}

// GetByID retrieves a token by chain, collection, and tokenId
func (h *TokenHandler) GetByID(c fiber.Ctx) error {
	chainIDStr := c.Params("chainId")
	collectionAddress := c.Params("collection")
	tokenID := c.Params("tokenId")

	chainID, err := strconv.Atoi(chainIDStr)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_chain_id",
			"message": "Invalid chain ID",
		})
	}

	token, err := h.tokenService.GetByID(c.Context(), chainID, collectionAddress, tokenID)
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error":   "not_found",
			"message": "Token not found",
		})
	}

	return c.JSON(token)
}

// ListByCollection retrieves tokens for a collection
func (h *TokenHandler) ListByCollection(c fiber.Ctx) error {
	chainIDStr := c.Params("chainId")
	collectionAddress := c.Params("collection")

	chainID, err := strconv.Atoi(chainIDStr)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_chain_id",
			"message": "Invalid chain ID",
		})
	}

	limit, _ := strconv.Atoi(c.Query("limit", "20"))
	offset, _ := strconv.Atoi(c.Query("offset", "0"))

	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}

	tokens, err := h.tokenService.ListByCollection(c.Context(), chainID, collectionAddress, limit, offset)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "fetch_failed",
			"message": "Failed to fetch tokens",
		})
	}

	return c.JSON(fiber.Map{
		"tokens": tokens,
		"limit":  limit,
		"offset": offset,
	})
}

// ListByOwner retrieves tokens owned by an address
func (h *TokenHandler) ListByOwner(c fiber.Ctx) error {
	ownerAddress := c.Params("address")
	if ownerAddress == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "missing_address",
			"message": "Owner address is required",
		})
	}

	limit, _ := strconv.Atoi(c.Query("limit", "20"))
	offset, _ := strconv.Atoi(c.Query("offset", "0"))

	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}

	tokens, err := h.tokenService.ListByOwner(c.Context(), ownerAddress, limit, offset)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "fetch_failed",
			"message": "Failed to fetch tokens",
		})
	}

	return c.JSON(fiber.Map{
		"tokens": tokens,
		"limit":  limit,
		"offset": offset,
	})
}
