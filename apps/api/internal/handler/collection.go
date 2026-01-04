package handler

import (
	"strconv"

	"github.com/gofiber/fiber/v3"
	"github.com/riftmarket/api/internal/model"
	"github.com/riftmarket/api/internal/service"
)

// CollectionHandler handles collection endpoints
type CollectionHandler struct {
	collectionService *service.CollectionService
}

// NewCollectionHandler creates a new collection handler
func NewCollectionHandler(collectionService *service.CollectionService) *CollectionHandler {
	return &CollectionHandler{collectionService: collectionService}
}

// GetByAddress retrieves a collection by chain ID and address
func (h *CollectionHandler) GetByAddress(c fiber.Ctx) error {
	chainIDStr := c.Params("chainId")
	address := c.Params("address")

	chainID, err := strconv.Atoi(chainIDStr)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_chain_id",
			"message": "Invalid chain ID",
		})
	}

	collection, err := h.collectionService.GetByAddress(c.Context(), chainID, address)
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error":   "not_found",
			"message": "Collection not found",
		})
	}

	return c.JSON(collection)
}

// List retrieves collections with pagination
func (h *CollectionHandler) List(c fiber.Ctx) error {
	limit, _ := strconv.Atoi(c.Query("limit", "20"))
	offset, _ := strconv.Atoi(c.Query("offset", "0"))

	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}

	collections, err := h.collectionService.List(c.Context(), limit, offset)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "fetch_failed",
			"message": "Failed to fetch collections",
		})
	}

	// Ensure we return empty array, not null
	if collections == nil {
		collections = []*model.Collection{}
	}

	return c.JSON(fiber.Map{
		"collections": collections,
		"limit":       limit,
		"offset":      offset,
	})
}

// GetStats retrieves collection statistics
func (h *CollectionHandler) GetStats(c fiber.Ctx) error {
	chainIDStr := c.Params("chainId")
	address := c.Params("address")

	chainID, err := strconv.Atoi(chainIDStr)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_chain_id",
			"message": "Invalid chain ID",
		})
	}

	stats, err := h.collectionService.GetStats(c.Context(), chainID, address)
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error":   "not_found",
			"message": "Collection stats not found",
		})
	}

	return c.JSON(stats)
}

// RefreshStats triggers a stats refresh for a collection
func (h *CollectionHandler) RefreshStats(c fiber.Ctx) error {
	chainIDStr := c.Params("chainId")
	address := c.Params("address")

	chainID, err := strconv.Atoi(chainIDStr)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_chain_id",
			"message": "Invalid chain ID",
		})
	}

	err = h.collectionService.UpdateStats(c.Context(), chainID, address)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "update_failed",
			"message": "Failed to update collection stats",
		})
	}

	return c.JSON(fiber.Map{
		"success": true,
		"message": "Stats updated successfully",
	})
}

// ImportRequest represents the request body for importing a collection
type ImportRequest struct {
	ChainID int    `json:"chainId"`
	Address string `json:"address"`
}

// Import imports a collection from an external source (Alchemy)
func (h *CollectionHandler) Import(c fiber.Ctx) error {
	var req ImportRequest
	if err := c.Bind().JSON(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_request",
			"message": "Invalid request body",
		})
	}

	if req.Address == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "missing_address",
			"message": "Collection address is required",
		})
	}

	if req.ChainID == 0 {
		req.ChainID = 1 // Default to Ethereum mainnet
	}

	collection, err := h.collectionService.Import(c.Context(), req.ChainID, req.Address)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "import_failed",
			"message": "Failed to import collection: " + err.Error(),
		})
	}

	return c.Status(fiber.StatusCreated).JSON(collection)
}
