package handler

import (
	"strconv"
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/riftmarket/api/internal/middleware"
	"github.com/riftmarket/api/internal/service"
)

// ListingHandler handles listing endpoints
type ListingHandler struct {
	listingService *service.ListingService
}

// NewListingHandler creates a new listing handler
func NewListingHandler(listingService *service.ListingService) *ListingHandler {
	return &ListingHandler{listingService: listingService}
}

// CreateListingRequest is the request for creating a listing
type CreateListingRequest struct {
	ChainID           int    `json:"chainId" validate:"required"`
	CollectionAddress string `json:"collectionAddress" validate:"required"`
	TokenID           string `json:"tokenId" validate:"required"`
	TakerAddress      string `json:"takerAddress"` // Optional: private sale
	PaymentToken      string `json:"paymentToken" validate:"required"`
	Price             string `json:"price" validate:"required"`
	Salt              string `json:"salt" validate:"required"`
	StartTime         int64  `json:"startTime" validate:"required"`
	EndTime           int64  `json:"endTime" validate:"required"`
	OrderHash         string `json:"orderHash" validate:"required"`
	Signature         string `json:"signature" validate:"required"`
}

// Create creates a new listing
func (h *ListingHandler) Create(c fiber.Ctx) error {
	// Get maker address from auth context
	auth := middleware.GetAuthContext(c)
	if auth == nil {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
			"error":   "unauthorized",
			"message": "Authentication required",
		})
	}

	var req CreateListingRequest
	if err := c.Bind().JSON(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_request",
			"message": "Invalid request body",
		})
	}

	if req.ChainID == 0 || req.CollectionAddress == "" || req.TokenID == "" ||
		req.Price == "" || req.Salt == "" || req.OrderHash == "" || req.Signature == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "missing_fields",
			"message": "Required fields are missing",
		})
	}

	input := service.CreateListingInput{
		ChainID:           req.ChainID,
		CollectionAddress: req.CollectionAddress,
		TokenID:           req.TokenID,
		MakerAddress:      auth.Address,
		TakerAddress:      req.TakerAddress,
		PaymentToken:      req.PaymentToken,
		Price:             req.Price,
		Salt:              req.Salt,
		StartTime:         time.Unix(req.StartTime, 0),
		EndTime:           time.Unix(req.EndTime, 0),
		OrderHash:         req.OrderHash,
		Signature:         req.Signature,
	}

	listing, err := h.listingService.Create(c.Context(), input)
	if err != nil {
		switch err {
		case service.ErrNotOwner:
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
				"error":   "not_owner",
				"message": "You do not own this token",
			})
		case service.ErrAlreadyListed:
			return c.Status(fiber.StatusConflict).JSON(fiber.Map{
				"error":   "already_listed",
				"message": "Token is already listed",
			})
		default:
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error":   "create_failed",
				"message": "Failed to create listing",
			})
		}
	}

	return c.Status(fiber.StatusCreated).JSON(listing)
}

// GetByID retrieves a listing by ID
func (h *ListingHandler) GetByID(c fiber.Ctx) error {
	id := c.Params("id")
	if id == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "missing_id",
			"message": "Listing ID is required",
		})
	}

	listing, err := h.listingService.GetByID(c.Context(), id)
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error":   "not_found",
			"message": "Listing not found",
		})
	}

	return c.JSON(listing)
}

// GetActiveByToken retrieves the active listing for a token
func (h *ListingHandler) GetActiveByToken(c fiber.Ctx) error {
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

	listing, err := h.listingService.GetActiveByToken(c.Context(), chainID, collectionAddress, tokenID)
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error":   "not_found",
			"message": "No active listing found",
		})
	}

	return c.JSON(listing)
}

// ListByCollection lists active listings for a collection
func (h *ListingHandler) ListByCollection(c fiber.Ctx) error {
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

	listings, err := h.listingService.ListByCollection(c.Context(), chainID, collectionAddress, limit, offset)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "fetch_failed",
			"message": "Failed to fetch listings",
		})
	}

	return c.JSON(fiber.Map{
		"listings": listings,
		"limit":    limit,
		"offset":   offset,
	})
}

// Cancel cancels a listing
func (h *ListingHandler) Cancel(c fiber.Ctx) error {
	// Get maker address from auth context
	auth := middleware.GetAuthContext(c)
	if auth == nil {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
			"error":   "unauthorized",
			"message": "Authentication required",
		})
	}

	id := c.Params("id")
	if id == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "missing_id",
			"message": "Listing ID is required",
		})
	}

	err := h.listingService.Cancel(c.Context(), id, auth.Address)
	if err != nil {
		switch err {
		case service.ErrListingNotFound:
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
				"error":   "not_found",
				"message": "Listing not found",
			})
		case service.ErrNotOwner:
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
				"error":   "forbidden",
				"message": "You can only cancel your own listings",
			})
		case service.ErrListingNotActive:
			return c.Status(fiber.StatusConflict).JSON(fiber.Map{
				"error":   "not_active",
				"message": "Listing is not active",
			})
		default:
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error":   "cancel_failed",
				"message": "Failed to cancel listing",
			})
		}
	}

	return c.JSON(fiber.Map{
		"status": "cancelled",
	})
}
